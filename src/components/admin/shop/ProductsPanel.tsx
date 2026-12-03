import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import ProductForm from './ProductForm'
import VariantsEditor from './VariantsEditor'
import UnitsEditor from './UnitsEditor'
import { downloadCsv, importProductsCsv, productsToCsv } from './productCsv'

type Product = Database['public']['Tables']['products']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type Brand = Database['public']['Tables']['brands']['Row']
type ProductWithRelations = Product & {
  categories: Pick<Category, 'slug' | 'name_fr'> | null
  brands: Pick<Brand, 'slug' | 'name'> | null
}

export default function ProductsPanel({ shopId }: { shopId: string }) {
  const [products, setProducts] = useState<ProductWithRelations[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [importNotice, setImportNotice] = useState<string | null>(null)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function refresh() {
    setLoading(true)
    const [productsResult, categoriesResult, brandsResult] = await Promise.all([
      supabase
        .from('products')
        .select('*, categories(slug, name_fr), brands(slug, name)')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('brands').select('*').order('name'),
    ])
    if (productsResult.error) setError(productsResult.error.message)
    setProducts(productsResult.data ?? [])
    setCategories(categoriesResult.data ?? [])
    setBrands(brandsResult.data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [shopId])

  async function removeProduct(product: Product) {
    if (!window.confirm(`Supprimer "${product.name}" ?`)) return
    const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id)
    if (deleteError) setError(deleteError.message)
    else refresh()
  }

  function exportCsv() {
    downloadCsv(`produits-${shopId}.csv`, productsToCsv(products))
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const result = await importProductsCsv(shopId, text, categories, brands)
    setImportNotice(
      `${result.imported} produit(s) importé(s)` + (result.errors.length ? ` — ${result.errors.length} erreur(s)` : ''),
    )
    setError(result.errors.length ? result.errors.join(' ') : null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    refresh()
  }

  if (editing) {
    const product = editing === 'new' ? null : editing
    return (
      <div>
        <ProductForm
          shopId={shopId}
          categories={categories}
          brands={brands}
          product={product}
          onCancel={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(saved)
            refresh()
          }}
        />
        {editing !== 'new' && product?.condition !== 'occasion' && <VariantsEditor productId={product!.id} />}
        {editing !== 'new' && product?.condition === 'occasion' && (
          <UnitsEditor shopId={shopId} productId={product!.id} />
        )}
        <button onClick={() => setEditing(null)} className="mt-3 text-sm text-slate-500 underline">
          ← Retour à la liste
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setEditing('new')}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Nouveau produit
        </button>
        <button onClick={exportCsv} className="rounded-md border border-slate-300 px-4 py-2 text-sm">
          Exporter CSV
        </button>
        <label className="cursor-pointer rounded-md border border-slate-300 px-4 py-2 text-sm">
          Importer CSV
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportFile} className="hidden" />
        </label>
      </div>

      {importNotice && <p className="mb-2 text-sm text-green-700">{importNotice}</p>}
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2">Produit</th>
            <th>Catégorie</th>
            <th>Marque</th>
            <th>Prix</th>
            <th>Statut</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-slate-100">
              <td className="py-2">{p.name}</td>
              <td>{p.categories?.name_fr ?? '—'}</td>
              <td>{p.brands?.name ?? '—'}</td>
              <td>{p.base_price_da} DA</td>
              <td>{p.is_published ? 'Publié' : 'Brouillon'}</td>
              <td className="space-x-2">
                <button onClick={() => setEditing(p)} className="text-sm text-blue-600 underline">
                  Modifier
                </button>
                <button onClick={() => removeProduct(p)} className="text-sm text-red-600 underline">
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
          {!loading && products.length === 0 && (
            <tr>
              <td colSpan={6} className="py-4 text-center text-slate-400">
                Aucun produit pour l'instant.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
