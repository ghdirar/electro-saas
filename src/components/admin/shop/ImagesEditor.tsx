import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type ProductImage = Database['public']['Tables']['product_images']['Row']

/** Several photos per product (URL-based, like the shop's own logo/banner fields), ordered for the storefront gallery. */
export default function ImagesEditor({ productId }: { productId: string }) {
  const [images, setImages] = useState<ProductImage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ url: '', alt_text: '' })

  async function refresh() {
    const { data, error: fetchError } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('sort_order')
    if (fetchError) setError(fetchError.message)
    setImages(data ?? [])
  }

  useEffect(() => {
    refresh()
  }, [productId])

  async function addImage(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const { error: insertError } = await supabase.from('product_images').insert({
      product_id: productId,
      url: form.url,
      alt_text: form.alt_text || null,
      sort_order: images.length,
    })
    if (insertError) {
      setError(insertError.message)
      return
    }
    setForm({ url: '', alt_text: '' })
    refresh()
  }

  async function removeImage(image: ProductImage) {
    if (!window.confirm('Supprimer cette image ?')) return
    const { error: deleteError } = await supabase.from('product_images').delete().eq('id', image.id)
    if (deleteError) setError(deleteError.message)
    else refresh()
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= images.length) return
    const a = images[index]
    const b = images[target]
    const [r1, r2] = await Promise.all([
      supabase.from('product_images').update({ sort_order: b.sort_order }).eq('id', a.id),
      supabase.from('product_images').update({ sort_order: a.sort_order }).eq('id', b.id),
    ])
    const updateError = r1.error ?? r2.error
    if (updateError) setError(updateError.message)
    refresh()
  }

  return (
    <div className="mt-3 rounded-md border border-slate-200 p-3">
      <h3 className="mb-2 text-sm font-medium text-slate-700">Photos</h3>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {images.map((img, index) => (
          <div key={img.id} className="w-28 rounded-md border border-slate-200 p-2 text-center">
            <img src={img.url} alt={img.alt_text ?? ''} className="mb-1 aspect-square w-full rounded object-cover" />
            <div className="flex items-center justify-center gap-1 text-xs">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                className="text-slate-500 underline disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={index === images.length - 1}
                onClick={() => move(index, 1)}
                className="text-slate-500 underline disabled:opacity-30"
              >
                ↓
              </button>
              <button type="button" onClick={() => removeImage(img)} className="text-red-600 underline">
                Suppr.
              </button>
            </div>
          </div>
        ))}
        {images.length === 0 && <p className="text-sm text-slate-400">Aucune photo pour l'instant.</p>}
      </div>

      <form onSubmit={addImage} className="mt-3 flex flex-wrap gap-2">
        <input
          required
          type="url"
          placeholder="URL de l'image"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          className="w-64 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          placeholder="Texte alternatif (optionnel)"
          value={form.alt_text}
          onChange={(e) => setForm({ ...form, alt_text: e.target.value })}
          className="w-48 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <button type="submit" className="rounded-md bg-slate-800 px-3 py-1 text-sm text-white">
          Ajouter
        </button>
      </form>
    </div>
  )
}
