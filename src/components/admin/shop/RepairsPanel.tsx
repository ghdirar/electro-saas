import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import RepairDetail from './RepairDetail'

type Repair = Database['public']['Tables']['repair_tickets']['Row'] & {
  customers: { name: string; phone: string } | null
}
type RepairStatus = Database['public']['Enums']['repair_status']

const STATUS_LABELS: Record<RepairStatus, string> = {
  recu: 'Reçu',
  diagnostic: 'Diagnostic',
  devis_envoye: 'Devis envoyé',
  accepte: 'Accepté',
  en_reparation: 'En réparation',
  pret: 'Prêt',
  remis: 'Remis',
  annule: 'Annulé',
}

const STATUSES = Object.keys(STATUS_LABELS) as RepairStatus[]

export default function RepairsPanel({ shopId }: { shopId: string }) {
  const [repairs, setRepairs] = useState<Repair[]>([])
  const [statusFilter, setStatusFilter] = useState<RepairStatus | 'tous'>('tous')
  const [openId, setOpenId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    let query = supabase
      .from('repair_tickets')
      .select('*, customers(name, phone)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
    if (statusFilter !== 'tous') query = query.eq('status', statusFilter)
    const { data, error: fetchError } = await query
    if (fetchError) setError(fetchError.message)
    setRepairs(data ?? [])
  }

  useEffect(() => {
    refresh()
  }, [shopId, statusFilter])

  if (openId) {
    return (
      <RepairDetail
        shopId={shopId}
        repairId={openId}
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
        onChange={(e) => setStatusFilter(e.target.value as RepairStatus | 'tous')}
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
          {repairs.map((r) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="py-2">
                {r.customers?.name}
                <br />
                <span className="text-xs text-slate-400">{r.customers?.phone}</span>
              </td>
              <td>
                {r.device_brand} {r.device_model}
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
          {repairs.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-slate-400">
                Aucune réparation pour l'instant.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
