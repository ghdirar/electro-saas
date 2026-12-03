import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'

// Keys used by the admin components that build WhatsApp links (OrdersPanel,
// RepairDetail, TradeInsPanel) - each falls back to its own hardcoded French
// default when the shop hasn't customized that template.
const TEMPLATES: { key: string; label: string; placeholders: string; default: string }[] = [
  {
    key: 'order_ready',
    label: 'Commande prête / expédiée',
    placeholders: '{{nom}}, {{numero}}',
    default: 'Bonjour {{nom}}, votre commande {{numero}} est prête.',
  },
  {
    key: 'repair_ready',
    label: 'Réparation prête',
    placeholders: '{{nom}}, {{appareil}}',
    default: 'Bonjour {{nom}}, votre {{appareil}} est réparé et prêt à être récupéré.',
  },
  {
    key: 'trade_in_estimate',
    label: 'Estimation de reprise prête',
    placeholders: '{{nom}}, {{montant}}',
    default: 'Bonjour {{nom}}, nous avons estimé votre reprise à {{montant}} DA.',
  },
]

export default function SettingsWhatsapp({ shopId }: { shopId: string }) {
  const [templates, setTemplates] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    supabase
      .from('shops')
      .select('whatsapp_templates')
      .eq('id', shopId)
      .single()
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) setError(fetchError.message)
        setTemplates((data?.whatsapp_templates as Record<string, string>) ?? {})
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shopId])

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    const { error: updateError } = await supabase.from('shops').update({ whatsapp_templates: templates }).eq('id', shopId)
    setSaving(false)
    if (updateError) setError(updateError.message)
    else setSaved(true)
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-slate-500">
        Personnalisez les messages WhatsApp envoyés aux clients. Laissez vide pour garder le message par défaut.
      </p>

      {TEMPLATES.map((t) => (
        <div key={t.key} className="rounded-md border border-slate-200 p-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t.label}</span>
            <span className="mb-1 block text-xs text-slate-400">Variables : {t.placeholders}</span>
            <textarea
              value={templates[t.key] ?? ''}
              onChange={(e) => setTemplates({ ...templates, [t.key]: e.target.value })}
              placeholder={t.default}
              rows={2}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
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
