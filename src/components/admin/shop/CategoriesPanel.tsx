import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Category = Database['public']['Tables']['categories']['Row']

export default function CategoriesPanel({ shopId }: { shopId: string }) {
  const [categories, setCategories] = useState<Category[]>([])
  const [active, setActive] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('shop_categories').select('category_id').eq('shop_id', shopId).eq('active', true),
    ]).then(([categoriesResult, shopCategoriesResult]) => {
      if (cancelled) return
      if (categoriesResult.error) setError(categoriesResult.error.message)
      setCategories(categoriesResult.data ?? [])
      setActive(new Set((shopCategoriesResult.data ?? []).map((r) => r.category_id)))
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [shopId])

  async function toggle(categoryId: string) {
    const isActive = active.has(categoryId)
    const { error: upsertError } = await supabase
      .from('shop_categories')
      .upsert({ shop_id: shopId, category_id: categoryId, active: !isActive })

    if (upsertError) {
      setError(upsertError.message)
      return
    }

    setActive((prev) => {
      const next = new Set(prev)
      if (isActive) next.delete(categoryId)
      else next.add(categoryId)
      return next
    })
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>

  return (
    <div>
      <p className="mb-3 text-sm text-slate-500">
        Catégories que ce magasin vend. Décochez celles qui ne s'appliquent pas.
      </p>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {categories.map((c) => (
          <li key={c.id}>
            <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm">
              <input type="checkbox" checked={active.has(c.id)} onChange={() => toggle(c.id)} />
              {c.name_fr}
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
