import { csvToRecords, toCsv } from '../../../lib/csv'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Product = Database['public']['Tables']['products']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type Brand = Database['public']['Tables']['brands']['Row']

const CSV_HEADERS = [
  'slug',
  'name',
  'category_slug',
  'brand_slug',
  'condition',
  'condition_rating',
  'base_price_da',
  'warranty_months',
  'is_published',
]

export function productsToCsv(
  products: (Product & { categories: Pick<Category, 'slug'> | null; brands: Pick<Brand, 'slug'> | null })[],
): string {
  return toCsv(
    CSV_HEADERS,
    products.map((p) => ({
      slug: p.slug,
      name: p.name,
      category_slug: p.categories?.slug ?? '',
      brand_slug: p.brands?.slug ?? '',
      condition: p.condition,
      condition_rating: p.condition_rating ?? '',
      base_price_da: p.base_price_da,
      warranty_months: p.warranty_months,
      is_published: p.is_published,
    })),
  )
}

/** Downloads a CSV file via a synthetic anchor click (avoids popup-blocker issues). */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export type ImportResult = { imported: number; errors: string[] }

/** Upserts rows from a product CSV (slug/name/category_slug/brand_slug/condition/condition_rating/base_price_da/warranty_months/is_published). */
export async function importProductsCsv(
  shopId: string,
  csvText: string,
  categories: Category[],
  brands: Brand[],
): Promise<ImportResult> {
  const records = csvToRecords(csvText)
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]))
  const brandBySlug = new Map(brands.map((b) => [b.slug, b.id]))

  const errors: string[] = []
  const rows: Database['public']['Tables']['products']['Insert'][] = []

  records.forEach((record, index) => {
    const line = index + 2 // +1 for header row, +1 for 1-based numbering
    const categoryId = categoryBySlug.get(record.category_slug)
    if (!record.slug || !record.name) {
      errors.push(`Ligne ${line} : slug et nom requis.`)
      return
    }
    if (!categoryId) {
      errors.push(`Ligne ${line} : catégorie "${record.category_slug}" inconnue.`)
      return
    }
    rows.push({
      shop_id: shopId,
      slug: record.slug,
      name: record.name,
      category_id: categoryId,
      brand_id: brandBySlug.get(record.brand_slug) ?? null,
      condition: (record.condition || 'neuf') as Database['public']['Enums']['product_condition'],
      condition_rating: record.condition_rating ? Number(record.condition_rating) : null,
      base_price_da: Number(record.base_price_da) || 0,
      warranty_months: Number(record.warranty_months) || 0,
      is_published: record.is_published === 'true',
    })
  })

  if (rows.length === 0) return { imported: 0, errors }

  const { error, count } = await supabase
    .from('products')
    .upsert(rows, { onConflict: 'shop_id,slug', count: 'exact' })

  if (error) errors.push(error.message)
  return { imported: error ? 0 : (count ?? rows.length), errors }
}
