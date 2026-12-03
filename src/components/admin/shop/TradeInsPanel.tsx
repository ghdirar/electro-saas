import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import TradeInDetail from './TradeInDetail'

type TradeIn = Database['public']['Tables']['trade_in_requests']['Row'] & {
  customers: { name: string; phone: string } | null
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

export default function TradeInsPanel({ shopId }: { shopId: string }) {
  const [requests, setRequests] = useState<TradeIn[]>([])
  const [statusFilter, setStatusFilter] = useState<TradeInStatus | 'tous'>('tous')
  const [openId, setOpenId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    let query = supabase
      .from('trade_in_requests')
      .select('*, customers(name, phone)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
    if (statusFilter !== 'tous') query = query.eq('status', statusFilter)
    const { data, error: fetchError } = await query
    if (fetchError) setError(fetchError.message)
    setRequests(data ?? [])
  }

  useEffect(() => {
    refresh()
  }, [shopId, statusFilter])

  if (openId) {
    return (
      <TradeInDetail
        requestId={openId}
        onBack={() => {
          setOpenId(null)
          refresh()
        }}
      />
    )
  }

  return (
    <div>
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as TradeInStatus | 'tous')}
        className="mb-3 rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        <option value="tous">Tous les statuts</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2">Client</th>
            <th>Appareil</th>
            <th>Statut</th>
            <th>Date</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="py-2">
                {r.customers?.name}
                <br />
                <span className="text-xs text-slate-400">{r.customers?.phone}</span>
              </td>
              <td>
                {r.brand} {r.model}
              </td>
              <td>{STATUS_LABELS[r.status]}</td>
              <td>{new Date(r.created_at).toLocaleDateString('fr-DZ')}</td>
              <td>
                <button onClick={() => setOpenId(r.id)} className="text-sm text-blue-600 underline">
                  Détail
                </button>
              </td>
            </tr>
          ))}
          {requests.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-slate-400">
                Aucune demande de reprise pour l'instant.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
