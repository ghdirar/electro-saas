import { useState } from 'react'
import { supabase } from '../../lib/supabase/client'

export default function WarrantyCheck({ shopId }: { shopId: string }) {
  const [imei, setImei] = useState('')
  const [phone, setPhone] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ found: boolean; endsAt: string | null; durationMonths: number | null } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)

  async function check(e: React.FormEvent) {
    e.preventDefault()
    if (honeypot) return // bot filled the hidden field
    setLoading(true)
    setError(null)
    setResult(null)
    const { data, error: rpcError } = await supabase.rpc('public_check_warranty', {
      p_shop_id: shopId,
      p_imei_or_serial: imei,
      p_phone: phone,
    })
    setLoading(false)
    if (rpcError) {
      setError(
        rpcError.message.includes('too many attempts')
          ? 'Trop de tentatives, réessayez dans quelques minutes.'
          : "IMEI/numéro de série et téléphone sont requis.",
      )
      return
    }
    const row = data?.[0]
    setResult({ found: row?.found ?? false, endsAt: row?.ends_at ?? null, durationMonths: row?.duration_months ?? null })
  }

  return (
    <form onSubmit={check} className="space-y-3">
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
        <label htmlFor="warranty-imei" className="block text-sm font-medium">IMEI ou numéro de série</label>
        <input
          id="warranty-imei"
          required
          maxLength={40}
          value={imei}
          onChange={(e) => setImei(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="warranty-phone" className="block text-sm font-medium">Téléphone</label>
        <input
          id="warranty-phone"
          required
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? 'Vérification…' : 'Vérifier'}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && result.found && (
        <p className="text-sm text-green-700">
          Garantie valide ({result.durationMonths} mois), jusqu'au{' '}
          {result.endsAt && new Date(result.endsAt).toLocaleDateString('fr-DZ')}.
        </p>
      )}
      {result && !result.found && (
        <p className="text-sm text-slate-500">Aucune garantie trouvée pour ces informations.</p>
      )}
    </form>
  )
}
