import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Shop = Database['public']['Tables']['shops']['Row']

const FIELDS: { key: keyof Shop; label: string; type?: string }[] = [
  { key: 'name', label: 'Nom du magasin' },
  { key: 'logo_url', label: 'Logo (URL)' },
  { key: 'banner_url', label: 'Bannière (URL)' },
  { key: 'primary_color', label: 'Couleur principale', type: 'color' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'whatsapp_phone', label: 'WhatsApp' },
  { key: 'address', label: 'Adresse' },
  { key: 'map_link', label: 'Lien Google Maps' },
  { key: 'instagram_url', label: 'Instagram (URL)' },
  { key: 'facebook_url', label: 'Facebook (URL)' },
]

export default function SettingsIdentity({ shopId }: { shopId: string }) {
  const [shop, setShop] = useState<Shop | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    supabase
      .from('shops')
      .select('*')
      .eq('id', shopId)
      .single()
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) setError(fetchError.message)
        setShop(data)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shopId])

  async function save() {
    if (!shop) return
    setSaving(true)
    setError(null)
    setSaved(false)

    const update = Object.fromEntries(FIELDS.map((f) => [f.key, shop[f.key]])) as Partial<Shop>
    const { error: updateError } = await supabase.from('shops').update(update).eq('id', shopId)

    setSaving(false)
    if (updateError) setError(updateError.message)
    else setSaved(true)
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>
  if (!shop) return <p className="text-red-600">{error ?? 'Magasin introuvable'}</p>

  return (
    <div className="max-w-md space-y-3">
      {FIELDS.map((f) => (
        <label key={f.key} className="block text-sm">
          <span className="mb-1 block text-slate-600">{f.label}</span>
          <input
            type={f.type ?? 'text'}
            value={(shop[f.key] as string) ?? ''}
            onChange={(e) => setShop({ ...shop, [f.key]: e.target.value })}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </label>
      ))}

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
  )
}
