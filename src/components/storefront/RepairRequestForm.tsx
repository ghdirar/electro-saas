import { useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { isValidAlgerianMobile } from '../../lib/phone'

export default function RepairRequestForm({ shopId, shopSlug }: { shopId: string; shopSlug: string }) {
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deviceBrand, setDeviceBrand] = useState('')
  const [deviceModel, setDeviceModel] = useState('')
  const [issueDescription, setIssueDescription] = useState('')
  const [requestedDate, setRequestedDate] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [trackingToken, setTrackingToken] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (honeypot) return // bot filled the hidden field
    setError(null)

    if (!isValidAlgerianMobile(customerPhone)) {
      setError('Le numéro de téléphone doit être un numéro algérien valide (ex: 0550111222).')
      return
    }

    setSubmitting(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('public_create_repair_request', {
        p_shop_id: shopId,
        p_request_id: crypto.randomUUID(),
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_device_brand: deviceBrand,
        p_device_model: deviceModel,
        p_issue_description: issueDescription,
        ...(requestedDate ? { p_requested_date: requestedDate } : {}),
      })
      if (rpcError) throw new Error(rpcError.message)
      setTrackingToken(data?.[0]?.token ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
    } finally {
      setSubmitting(false)
    }
  }

  if (trackingToken) {
    return (
      <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm">
        <p className="mb-2 font-medium">Votre demande de réparation a bien été envoyée.</p>
        <p>
          Suivez son statut ici :{' '}
          <a href={`/s/${shopSlug}/reparation/${trackingToken}`} className="text-blue-600 underline">
            /s/{shopSlug}/reparation/{trackingToken}
          </a>
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div>
        <label htmlFor="repair-name" className="block text-sm font-medium">Nom</label>
        <input
          id="repair-name"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="repair-phone" className="block text-sm font-medium">Téléphone</label>
        <input
          id="repair-phone"
          required
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="0550111222"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="repair-brand" className="block text-sm font-medium">Marque</label>
          <input
            id="repair-brand"
            required
            value={deviceBrand}
            onChange={(e) => setDeviceBrand(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="repair-model" className="block text-sm font-medium">Modèle</label>
          <input
            id="repair-model"
            required
            value={deviceModel}
            onChange={(e) => setDeviceModel(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="repair-issue" className="block text-sm font-medium">Panne décrite</label>
        <textarea
          id="repair-issue"
          required
          value={issueDescription}
          onChange={(e) => setIssueDescription(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="repair-date" className="block text-sm font-medium">Date souhaitée (optionnel)</label>
        <input
          id="repair-date"
          type="date"
          value={requestedDate}
          onChange={(e) => setRequestedDate(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {submitting ? 'Envoi…' : 'Envoyer ma demande'}
      </button>
    </form>
  )
}
