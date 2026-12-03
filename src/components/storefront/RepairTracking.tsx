import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/client'

const STATUS_LABELS: Record<string, string> = {
  recu: 'Reçu',
  diagnostic: 'Diagnostic',
  devis_envoye: 'Devis envoyé',
  accepte: 'Accepté',
  en_reparation: 'En réparation',
  pret: 'Prêt',
  remis: 'Remis',
  annule: 'Annulé',
}

export default function RepairTracking({ token }: { token: string }) {
  const [data, setData] = useState<{
    status: string
    device_brand: string
    device_model: string
    issue_description: string
    requested_date: string | null
    quote_da: number | null
    created_at: string
  } | null>(null)
  const [history, setHistory] = useState<{ status: string; created_at: string }[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const [{ data: rows, error: rpcError }, { data: historyRows }] = await Promise.all([
        supabase.rpc('public_get_repair_by_token', { p_token: token }),
        supabase.rpc('public_list_repair_status_history', { p_token: token }),
      ])
      if (rpcError) setError(rpcError.message)
      setData(rows?.[0] ?? null)
      setHistory(historyRows ?? [])
    }
    load()
  }, [token])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!data) return <p className="text-sm text-slate-400">Chargement…</p>

  return (
    <div className="rounded-lg border border-slate-200 p-4 text-sm">
      <p className="mb-2 font-bold">
        {data.device_brand} {data.device_model}
      </p>
      <p className="mb-2">
        Statut : <span className="font-medium">{STATUS_LABELS[data.status] ?? data.status}</span>
      </p>
      <p className="mb-2 text-slate-500">{data.issue_description}</p>
      {data.quote_da != null && <p className="mb-2">Devis : {data.quote_da} DA</p>}

      {history.length > 0 && (
        <ul className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
          {history.map((h, i) => (
            <li key={i}>
              {STATUS_LABELS[h.status] ?? h.status} — {new Date(h.created_at).toLocaleString('fr-DZ')}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
