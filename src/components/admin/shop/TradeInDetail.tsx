import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import { fillTemplate } from '../../../lib/whatsappTemplate'

type TradeIn = Database['public']['Tables']['trade_in_requests']['Row'] & {
  customers: { name: string; phone: string } | null
  products: { name: string } | null
}
type TradeInStatus = Database['public']['Enums']['trade_in_status']

const STATUS_LABELS: Record<TradeInStatus, string> = {
  nouvelle: 'Nouvelle',
  estimee: 'Estimée',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
  finalisee: 'Finalisée',
}

const STATUSES = Object.keys(STATUS_LABELS) as TradeInStatus[]

export default function TradeInDetail({ requestId, onBack }: { requestId: string; onBack: () => void }) {
  const [request, setRequest] = useState<TradeIn | null>(null)
  const [photoUrls, setPhotoUrls] = useState<string[]>([])
  const [status, setStatus] = useState<TradeInStatus>('nouvelle')
  const [estimateDa, setEstimateDa] = useState('')
  const [estimateValidUntil, setEstimateValidUntil] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [whatsappTemplates, setWhatsappTemplates] = useState<Record<string, string>>({})

  async function load() {
    const { data, error: fetchError } = await supabase
      .from('trade_in_requests')
      .select('*, customers(name, phone), products(name)')
      .eq('id', requestId)
      .single()

    if (data?.shop_id) {
      supabase
        .from('shops')
        .select('whatsapp_templates')
        .eq('id', data.shop_id)
        .single()
        .then(({ data: shopData }) => setWhatsappTemplates((shopData?.whatsapp_templates as Record<string, string>) ?? {}))
    }
    if (fetchError) setError(fetchError.message)
    const row = data as TradeIn | null
    setRequest(row)
    setStatus((row?.status as TradeInStatus) ?? 'nouvelle')
    setEstimateDa(row?.estimate_da != null ? String(row.estimate_da) : '')
    setEstimateValidUntil(row?.estimate_valid_until ?? '')

    const { data: photos } = await supabase
      .from('trade_in_photos')
      .select('url')
      .eq('trade_in_request_id', requestId)
      .order('sort_order')
    if (photos && photos.length > 0) {
      const { data: signed } = await supabase.storage
        .from('trade-in-photos')
        .createSignedUrls(
          photos.map((p) => p.url),
          3600,
        )
      setPhotoUrls((signed ?? []).map((s) => s.signedUrl).filter((u): u is string => !!u))
    } else {
      setPhotoUrls([])
    }
  }

  useEffect(() => {
    load()
  }, [requestId])

  async function save() {
    setSaving(true)
    setError(null)
    const { error: updateError } = await supabase
      .from('trade_in_requests')
      .update({
        status,
        estimate_da: estimateDa ? parseInt(estimateDa, 10) : null,
        estimate_valid_until: estimateValidUntil || null,
      })
      .eq('id', requestId)
    setSaving(false)
    if (updateError) setError(updateError.message)
    else load()
  }

  if (!request) {
    return (
      <div>
        <button onClick={onBack} className="mb-3 text-sm text-blue-600 underline">
          ← Retour
        </button>
        {error ? <p className="text-sm text-red-600">{error}</p> : <p className="text-sm text-slate-400">Chargement…</p>}
      </div>
    )
  }

  return (
    <div>
      <button onClick={onBack} className="mb-3 text-sm text-blue-600 underline">
        ← Retour
      </button>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <div className="mb-4 rounded-lg border border-slate-200 p-4 text-sm">
        <h3 className="font-bold">
          {request.brand} {request.model} {request.storage_gb ? `(${request.storage_gb} Go)` : ''}
        </h3>
        <p className="text-slate-500">
          {request.customers?.name} — {request.customers?.phone}
        </p>
        {request.customers?.phone && (
          <a
            href={`https://wa.me/${request.customers.phone.replace(/\D/g, '')}${
              request.estimate_da
                ? `?text=${encodeURIComponent(
                    fillTemplate(
                      whatsappTemplates.trade_in_estimate,
                      'Bonjour {{nom}}, nous avons estimé votre reprise à {{montant}} DA.',
                      { nom: request.customers.name, montant: String(request.estimate_da) },
                    ),
                  )}`
                : ''
            }`}
            target="_blank"
            rel="noopener"
            className="text-sm text-green-700 underline"
          >
            Contacter via WhatsApp
          </a>
        )}
        {request.device_condition && <p className="mt-2">État déclaré : {request.device_condition}</p>}
        {request.battery_health_pct != null && <p>Batterie : {request.battery_health_pct}%</p>}
        {request.accessories && <p>Accessoires : {request.accessories}</p>}
        {request.products?.name && <p>Produit souhaité : {request.products.name}</p>}
      </div>

      {photoUrls.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {photoUrls.map((url, i) => (
            <img key={i} src={url} alt="" className="h-24 w-24 rounded-md object-cover" />
          ))}
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium">Statut</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TradeInStatus)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Estimation (DA)</label>
          <input
            type="number"
            value={estimateDa}
            onChange={(e) => setEstimateDa(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Valable jusqu'au</label>
          <input
            type="date"
            value={estimateValidUntil}
            onChange={(e) => setEstimateValidUntil(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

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
