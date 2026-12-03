import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Order = Database['public']['Tables']['orders']['Row'] & {
  customers: { name: string; phone: string } | null
}
type OrderItem = Database['public']['Tables']['order_items']['Row']
type StatusHistory = Database['public']['Tables']['order_status_history']['Row']
type OrderStatus = Database['public']['Enums']['order_status']

const STATUS_LABELS: Record<OrderStatus, string> = {
  recue: 'Reçue',
  confirmee: 'Confirmée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  retournee: 'Retournée',
  annulee: 'Annulée',
}

export default function OrderDetail({ orderId, onBack }: { orderId: string; onBack: () => void }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<OrderItem[]>([])
  const [history, setHistory] = useState<StatusHistory[]>([])
  const [rejectionReason, setRejectionReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function load() {
    const [{ data: orderData, error: orderError }, { data: itemsData }, { data: historyData }] = await Promise.all([
      supabase.from('orders').select('*, customers(name, phone)').eq('id', orderId).single(),
      supabase.from('order_items').select('*').eq('order_id', orderId),
      supabase.from('order_status_history').select('*').eq('order_id', orderId).order('created_at'),
    ])
    if (orderError) setError(orderError.message)
    setOrder(orderData as Order | null)
    setRejectionReason(orderData?.rejection_reason ?? '')
    setItems(itemsData ?? [])
    setHistory(historyData ?? [])
  }

  useEffect(() => {
    load()
  }, [orderId])

  async function saveRejectionReason() {
    setSaving(true)
    const { error: updateError } = await supabase
      .from('orders')
      .update({ rejection_reason: rejectionReason || null })
      .eq('id', orderId)
    if (updateError) setError(updateError.message)
    setSaving(false)
  }

  if (!order) {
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

      <div className="mb-4 rounded-lg border border-slate-200 p-4">
        <h3 className="font-bold">{order.customers?.name}</h3>
        <p className="text-sm text-slate-500">{order.customers?.phone}</p>
        {order.customers?.phone && (
          <a
            href={`https://wa.me/${order.customers.phone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener"
            className="text-sm text-green-700 underline"
          >
            Contacter via WhatsApp
          </a>
        )}
        <p className="mt-2 text-sm">
          {order.mode === 'livraison' ? `Livraison — ${order.wilaya_code}, ${order.delivery_address}` : 'Retrait en magasin'}
        </p>
        {order.note && <p className="mt-1 text-sm italic text-slate-500">Note : {order.note}</p>}
      </div>

      <h4 className="mb-2 font-semibold">Articles</h4>
      <table className="mb-4 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th>Produit</th>
            <th>Prix</th>
            <th>Qté</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id} className="border-b border-slate-100">
              <td>{it.name_snapshot}</td>
              <td>{it.unit_price_da} DA</td>
              <td>{it.quantity}</td>
              <td>{it.line_total_da} DA</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mb-1 text-sm">Sous-total : {order.subtotal_da} DA</p>
      <p className="mb-1 text-sm">Livraison : {order.delivery_fee_da} DA</p>
      <p className="mb-4 font-bold">Total : {order.total_da} DA</p>

      {order.status === 'annulee' && (
        <div className="mb-4">
          <label className="block text-sm font-medium">Motif d'annulation</label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            rows={2}
          />
          <button
            onClick={saveRejectionReason}
            disabled={saving}
            className="mt-1 rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            Enregistrer
          </button>
        </div>
      )}

      <h4 className="mb-2 font-semibold">Historique</h4>
      <ul className="text-sm">
        {history.map((h) => (
          <li key={h.id} className="border-b border-slate-100 py-1">
            {STATUS_LABELS[h.status]} — {new Date(h.created_at).toLocaleString('fr-DZ')}
          </li>
        ))}
      </ul>
    </div>
  )
}
