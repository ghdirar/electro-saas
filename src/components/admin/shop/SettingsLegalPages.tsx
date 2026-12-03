import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type PageType = Database['public']['Enums']['legal_page_type']

const PAGE_TYPES: { type: PageType; label: string }[] = [
  { type: 'privacy', label: 'Politique de confidentialité' },
  { type: 'terms', label: "Conditions d'utilisation" },
  { type: 'returns_warranty', label: 'Retours & garantie' },
]

export default function SettingsLegalPages({ shopId }: { shopId: string }) {
  const [active, setActive] = useState<PageType>('privacy')
  const [contentFr, setContentFr] = useState('')
  const [contentAr, setContentAr] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setSaved(false)
    supabase
      .from('legal_pages')
      .select('content_fr, content_ar')
      .eq('shop_id', shopId)
      .eq('page_type', active)
      .maybeSingle()
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) setError(fetchError.message)
        setContentFr(data?.content_fr ?? '')
        setContentAr(data?.content_ar ?? '')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shopId, active])

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)

    const { error: upsertError } = await supabase
      .from('legal_pages')
      .upsert(
        { shop_id: shopId, page_type: active, content_fr: contentFr, content_ar: contentAr },
        { onConflict: 'shop_id,page_type' },
      )

    setSaving(false)
    if (upsertError) setError(upsertError.message)
    else setSaved(true)
  }

  return (
    <div className="max-w-2xl">
      <nav className="mb-3 flex gap-2 text-sm">
        {PAGE_TYPES.map((p) => (
          <button
            key={p.type}
            onClick={() => setActive(p.type)}
            className={active === p.type ? 'rounded-full bg-slate-800 px-3 py-1 text-white' : 'rounded-full bg-slate-100 px-3 py-1'}
          >
            {p.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <p className="text-slate-400">Chargement…</p>
      ) : (
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600">Contenu (français)</span>
            <textarea
              value={contentFr}
              onChange={(e) => setContentFr(e.target.value)}
              rows={8}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600">Contenu (arabe)</span>
            <textarea
              value={contentAr}
              onChange={(e) => setContentAr(e.target.value)}
              dir="rtl"
              rows={8}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {saved && <p className="text-sm text-green-600">Enregistré.</p>}

          <button
            onClick={save}
            disabled={saving}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      )}
    </div>
  )
}
