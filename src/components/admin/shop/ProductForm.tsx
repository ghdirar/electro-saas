import { useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Product = Database['public']['Tables']['products']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type Brand = Database['public']['Tables']['brands']['Row']
type Condition = Database['public']['Enums']['product_condition']

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'reconditionne', label: 'Reconditionné' },
  { value: 'occasion', label: 'Occasion' },
]

export default function ProductForm({
  shopId,
  categories,
  brands,
  product,
  onSaved,
  onCancel,
}: {
  shopId: string
  categories: Category[]
  brands: Brand[]
  product: Product | null
  onSaved: (product: Product) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    slug: product?.slug ?? '',
    name: product?.name ?? '',
    category_id: product?.category_id ?? categories[0]?.id ?? '',
    brand_id: product?.brand_id ?? '',
    condition: product?.condition ?? ('neuf' as Condition),
    condition_rating: product?.condition_rating?.toString() ?? '',
    base_price_da: product?.base_price_da ?? 0,
    warranty_months: product?.warranty_months ?? 0,
    description_fr: product?.description_fr ?? '',
    is_published: product?.is_published ?? false,
  })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const payload = {
      shop_id: shopId,
      slug: form.slug,
      name: form.name,
      category_id: form.category_id,
      brand_id: form.brand_id || null,
      condition: form.condition,
      condition_rating: form.condition_rating === '' ? null : Number(form.condition_rating),
      base_price_da: form.base_price_da,
      warranty_months: form.warranty_months,
      description_fr: form.description_fr || null,
      is_published: form.is_published,
    }

    const query = product
      ? supabase.from('products').update(payload).eq('id', product.id).select().single()
      : supabase.from('products').insert(payload).select().single()

    const { data, error: saveError } = await query
    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }
    if (data) onSaved(data)
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-4">
      <input
        required
        placeholder="slug (ex: iphone-13-128go)"
        value={form.slug}
        onChange={(e) => setForm({ ...form, slug: e.target.value })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        required
        placeholder="Nom"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <select
        required
        value={form.category_id}
        onChange={(e) => setForm({ ...form, category_id: e.target.value })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name_fr}
          </option>
        ))}
      </select>
      <select
        value={form.brand_id}
        onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        <option value="">Aucune marque</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
      <select
        value={form.condition}
        onChange={(e) => setForm({ ...form, condition: e.target.value as Condition })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        {CONDITIONS.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        type="number"
        min={1}
        max={10}
        placeholder="Note d'état /10 (occasion/reconditionné)"
        value={form.condition_rating}
        onChange={(e) => setForm({ ...form, condition_rating: e.target.value })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        required
        type="number"
        min={0}
        placeholder="Prix de base (DA)"
        value={form.base_price_da}
        onChange={(e) => setForm({ ...form, base_price_da: Number(e.target.value) })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        type="number"
        min={0}
        placeholder="Garantie (mois)"
        value={form.warranty_months}
        onChange={(e) => setForm({ ...form, warranty_months: Number(e.target.value) })}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <textarea
        placeholder="Description"
        value={form.description_fr}
        onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
        className="col-span-2 rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      <label className="col-span-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.is_published}
          onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
        />
        Publié (visible sur la vitrine)
      </label>

      {error && <p className="col-span-2 text-sm text-red-600">{error}</p>}

      <div className="col-span-2 flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-md px-4 py-2 text-sm text-slate-500">
          Annuler
        </button>
      </div>
    </form>
  )
}
