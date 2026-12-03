import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/client'

const STATUS_LABELS: Record<string, string> = {
  nouvelle: 'Nouvelle',
  estimee: 'Estimée',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
  finalisee: 'Finalisée',
}

export default function TradeInTracking({ token }: { token: string }) {
  const [data, setData] = useState<{
    status: string
    brand: string
    model: string
    storage_gb: number | null
    device_condition: string | null
    estimate_da: number | null
    estimate_valid_until: string | null
    created_at: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data: rows, error: rpcError } = await supabase.rpc('public_get_trade_in_by_token', { p_token: token })
      if (rpcError) setError(rpcError.message)
      setData(rows?.[0] ?? null)
    }
    load()
  }, [token])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!data) return <p className="text-sm text-slate-400">Chargement…</p>

  return (
    <div className="rounded-lg border border-slate-200 p-4 text-sm">
      <p className="mb-2 font-bold">
        {data.brand} {data.model} {data.storage_gb ? `(${data.storage_gb} Go)` : ''}
      </p>
      <p className="mb-2">
        Statut : <span className="font-medium">{STATUS_LABELS[data.status] ?? data.status}</span>
      </p>
      {data.estimate_da != null && (
        <p className="mb-1">
          Estimation : {data.estimate_da} DA
          {data.estimate_valid_until && ` (valable jusqu'au ${new Date(data.estimate_valid_until).toLocaleDateString('fr-DZ')})`}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-400">
        Soumise le {new Date(data.created_at).toLocaleDateString('fr-DZ')}
      </p>
    </div>
  )
}
