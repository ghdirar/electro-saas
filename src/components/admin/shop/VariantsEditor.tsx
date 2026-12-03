import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Variant = Database['public']['Tables']['product_variants']['Row']

/** Quantity-based stock (storage/RAM/color combos) for a new/reconditioned product. */
export default function VariantsEditor({ productId }: { productId: string }) {
  const [variants, setVariants] = useState<Variant[]>([])
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ storage_gb: '', ram_gb: '', color: '', price_da: '', stock_quantity: '0' })

  async function refresh() {
    const { data, error: fetchError } = await supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', productId)
      .order('created_at')
    if (fetchError) setError(fetchError.message)
    setVariants(data ?? [])
  }

  useEffect(() => {
    refresh()
  }, [productId])

  async function addVariant(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const { error: insertError } = await supabase.from('product_variants').insert({
      product_id: productId,
      storage_gb: form.storage_gb ? Number(form.storage_gb) : null,
      ram_gb: form.ram_gb ? Number(form.ram_gb) : null,
      color: form.color || null,
      price_da: Number(form.price_da),
      stock_quantity: Number(form.stock_quantity),
    })
    if (insertError) {
      setError(insertError.message)
      return
    }
    setForm({ storage_gb: '', ram_gb: '', color: '', price_da: '', stock_quantity: '0' })
    refresh()
  }

  async function updateStock(variant: Variant, stock: number) {
    const { error: updateError } = await supabase
      .from('product_variants')
      .update({ stock_quantity: stock })
      .eq('id', variant.id)
    if (updateError) setError(updateError.message)
    else refresh()
  }

  async function removeVariant(variant: Variant) {
    if (!window.confirm('Supprimer cette variante ?')) return
    const { error: deleteError } = await supabase.from('product_variants').delete().eq('id', variant.id)
    if (deleteError) setError(deleteError.message)
    else refresh()
  }

  return (
    <div className="mt-3 rounded-md border border-slate-200 p-3">
      <h3 className="mb-2 text-sm font-medium text-slate-700">Variantes (stockage / RAM / couleur)</h3>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-slate-500">
            <th>Stockage</th>
            <th>RAM</th>
            <th>Couleur</th>
            <th>Prix (DA)</th>
            <th>Stock</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {variants.map((v) => (
            <tr key={v.id} className="border-t border-slate-100">
              <td>{v.storage_gb ? `${v.storage_gb} Go` : '—'}</td>
              <td>{v.ram_gb ? `${v.ram_gb} Go` : '—'}</td>
              <td>{v.color ?? '—'}</td>
              <td>{v.price_da}</td>
              <td>
                <input
                  type="number"
                  min={0}
                  defaultValue={v.stock_quantity}
                  onBlur={(e) => updateStock(v, Number(e.target.value))}
                  className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                />
              </td>
              <td>
                <button onClick={() => removeVariant(v)} className="text-sm text-red-600 underline">
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form onSubmit={addVariant} className="mt-2 flex flex-wrap gap-2">
        <input
          placeholder="Go stockage"
          value={form.storage_gb}
          onChange={(e) => setForm({ ...form, storage_gb: e.target.value })}
          className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          placeholder="Go RAM"
          value={form.ram_gb}
          onChange={(e) => setForm({ ...form, ram_gb: e.target.value })}
          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          placeholder="Couleur"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
          className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          required
          type="number"
          min={0}
          placeholder="Prix (DA)"
          value={form.price_da}
          onChange={(e) => setForm({ ...form, price_da: e.target.value })}
          className="w-28 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          type="number"
          min={0}
          placeholder="Stock"
          value={form.stock_quantity}
          onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <button type="submit" className="rounded-md bg-slate-800 px-3 py-1 text-sm text-white">
          Ajouter
        </button>
      </form>
    </div>
  )
}
