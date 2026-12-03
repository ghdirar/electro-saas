import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import OrderDetail from './OrderDetail'
import { fillTemplate } from '../../../lib/whatsappTemplate'

type Order = Database['public']['Tables']['orders']['Row'] & {
  customers: { name: string; phone: string } | null
}
type OrderStatus = Database['public']['Enums']['order_status']

const STATUS_LABELS: Record<OrderStatus, string> = {
  recue: 'Reçue',
  confirmee: 'Confirmée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  retournee: 'Retournée',
  annulee: 'Annulée',
}

const STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[]

export default function OrdersPanel({ shopId }: { shopId: string }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'tous'>('tous')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [openOrderId, setOpenOrderId] = useState<string | null>(null)
  const [whatsappTemplates, setWhatsappTemplates] = useState<Record<string, string>>({})

  useEffect(() => {
    supabase
      .from('shops')
      .select('whatsapp_templates')
      .eq('id', shopId)
      .single()
      .then(({ data }) => setWhatsappTemplates((data?.whatsapp_templates as Record<string, string>) ?? {}))
  }, [shopId])

  async function refresh() {
    setLoading(true)
    let query = supabase
      .from('orders')
      .select('*, customers(name, phone)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
    if (statusFilter !== 'tous') query = query.eq('status', statusFilter)

    const { data, error: fetchError } = await query
    if (fetchError) setError(fetchError.message)
    setOrders(data ?? [])
    setSelected(new Set())
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [shopId, statusFilter])

  async function updateStatus(orderId: string, status: OrderStatus) {
    const { error: updateError } = await supabase.from('orders').update({ status }).eq('id', orderId)
    if (updateError) setError(updateError.message)
    else refresh()
  }

  async function applyBulkStatus(status: OrderStatus) {
    if (selected.size === 0) return
    const { error: updateError } = await supabase
      .from('orders')
      .update({ status })
      .in('id', Array.from(selected))
    if (updateError) setError(updateError.message)
    else refresh()
  }

  function toggleSelected(orderId: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(orderId)) next.delete(orderId)
      else next.add(orderId)
      return next
    })
  }

  if (openOrderId) {
    return <OrderDetail orderId={openOrderId} onBack={() => { setOpenOrderId(null); refresh() }} />
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'tous')}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="tous">Tous les statuts</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        {selected.size > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <span>{selected.size} sélectionnée(s)</span>
            <select
              onChange={(e) => {
                if (e.target.value) applyBulkStatus(e.target.value as OrderStatus)
                e.target.value = ''
              }}
              defaultValue=""
              className="rounded-md border border-slate-300 px-2 py-1 text-sm"
            >
              <option value="" disabled>
                Changer le statut…
              </option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2"></th>
            <th>Client</th>
            <th>Mode</th>
            <th>Total</th>
            <th>Statut</th>
            <th>Date</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-slate-100">
              <td className="py-2">
                <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggleSelected(o.id)} />
              </td>
              <td>
                {o.customers?.name}
                <br />
                <span className="text-xs text-slate-400">{o.customers?.phone}</span>
              </td>
              <td>{o.mode === 'livraison' ? `Livraison (${o.wilaya_code})` : 'Retrait'}</td>
              <td>{o.total_da} DA</td>
              <td>
                <select
                  value={o.status}
                  onChange={(e) => updateStatus(o.id, e.target.value as OrderStatus)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </td>
              <td>{new Date(o.created_at).toLocaleDateString('fr-DZ')}</td>
              <td className="space-x-2">
                {o.customers?.phone && (
                  <a
                    href={`https://wa.me/${o.customers.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      fillTemplate(
                        whatsappTemplates.order_ready,
                        'Bonjour {{nom}}, concernant votre commande {{numero}} : ',
                        { nom: o.customers.name, numero: `${o.total_da} DA` },
                      ),
                    )}`}
                    target="_blank"
                    rel="noopener"
                    className="text-sm text-green-700 underline"
                  >
                    WhatsApp
                  </a>
                )}
                <button onClick={() => setOpenOrderId(o.id)} className="text-sm text-blue-600 underline">
                  Détail
                </button>
              </td>
            </tr>
          ))}
          {!loading && orders.length === 0 && (
            <tr>
              <td colSpan={7} className="py-4 text-center text-slate-400">
                Aucune commande.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
