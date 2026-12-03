import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { cartTotal, clearCart, getCart, removeFromCart, updateQuantity, type CartItem } from '../../lib/cart'

type DeliveryZone = {
  wilaya_code: string
  wilaya_name_fr: string
  price_da: number
  free_above_da: number | null
}

function lineKey(item: CartItem): string {
  return item.variantId ?? item.productUnitId ?? ''
}

export default function CartCheckout({ shopId, shopSlug }: { shopId: string; shopSlug: string }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [zones, setZones] = useState<DeliveryZone[]>([])
  const [mode, setMode] = useState<'livraison' | 'retrait'>('retrait')
  const [form, setForm] = useState({ name: '', phone: '', wilayaCode: '', address: '', note: '' })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setItems(getCart(shopSlug))
    supabase.rpc('public_list_delivery_zones', { p_shop_id: shopId }).then(({ data }) => {
      setZones(data ?? [])
      if (data && data.length > 0) setForm((f) => ({ ...f, wilayaCode: data[0].wilaya_code }))
    })
  }, [shopSlug, shopId])

  const subtotal = cartTotal(items)
  const zone = zones.find((z) => z.wilaya_code === form.wilayaCode)
  const deliveryFee = mode === 'livraison' && zone ? (zone.free_above_da !== null && subtotal >= zone.free_above_da ? 0 : zone.price_da) : 0
  const total = subtotal + deliveryFee

  function setQuantity(item: CartItem, quantity: number) {
    const updated = updateQuantity(shopSlug, lineKey(item), quantity)
    setItems(updated)
  }

  function remove(item: CartItem) {
    setItems(removeFromCart(shopSlug, lineKey(item)))
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (items.length === 0) {
      setError('Le panier est vide.')
      return
    }
    if (mode === 'livraison' && !form.wilayaCode) {
      setError('Choisissez une wilaya de livraison.')
      return
    }

    setSubmitting(true)

    const idempotencyKey =
      window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

    const { data, error: rpcError } = await supabase.rpc('public_create_order', {
      p_shop_id: shopId,
      p_customer_name: form.name,
      p_customer_phone: form.phone,
      p_mode: mode,
      p_wilaya_code: mode === 'livraison' ? form.wilayaCode : '',
      p_delivery_address: mode === 'livraison' ? form.address : '',
      p_note: form.note,
      p_items: items.map((i) => ({
        variant_id: i.variantId,
        product_unit_id: i.productUnitId,
        quantity: i.quantity,
      })),
      p_idempotency_key: idempotencyKey,
    })

    setSubmitting(false)

    if (rpcError) {
      setError(rpcError.message)
      return
    }

    const order = data?.[0]
    if (order) {
      clearCart(shopSlug)
      window.location.href = `/s/${shopSlug}/commande/${order.order_token}`
    }
  }

  if (items.length === 0) {
    return <p className="px-4 py-10 text-center text-slate-400">Votre panier est vide.</p>
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <ul className="divide-y divide-slate-200">
        {items.map((item) => (
          <li key={lineKey(item)} className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium">{item.name}</p>
              {item.variantLabel && <p className="text-xs text-slate-500">{item.variantLabel}</p>}
              <p className="text-sm text-slate-500">{item.unitPriceDa} DA</p>
            </div>
            <div className="flex items-center gap-2">
              {item.variantId ? (
                <input
                  type="number"
                  min={0}
                  value={item.quantity}
                  onChange={(e) => setQuantity(item, Number(e.target.value))}
                  className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                />
              ) : (
                <span className="text-sm text-slate-500">x1</span>
              )}
              <button onClick={() => remove(item)} className="text-sm text-red-600 underline">
                Retirer
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={handleCheckout} className="mt-6 space-y-3 border-t border-slate-200 pt-6">
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-1">
            <input type="radio" checked={mode === 'retrait'} onChange={() => setMode('retrait')} />
            Retrait en magasin
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" checked={mode === 'livraison'} onChange={() => setMode('livraison')} />
            Livraison
          </label>
        </div>

        <input
          required
          placeholder="Nom"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Téléphone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />

        {mode === 'livraison' && (
          <>
            <select
              value={form.wilayaCode}
              onChange={(e) => setForm({ ...form, wilayaCode: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {zones.map((z) => (
                <option key={z.wilaya_code} value={z.wilaya_code}>
                  {z.wilaya_name_fr} — {z.price_da} DA
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Adresse de livraison"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </>
        )}

        <textarea
          placeholder="Note (optionnel)"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="flex justify-between text-sm">
          <span>Sous-total</span>
          <span>{subtotal} DA</span>
        </div>
        {mode === 'livraison' && (
          <div className="flex justify-between text-sm">
            <span>Livraison</span>
            <span>{deliveryFee} DA</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold">
          <span>Total</span>
          <span>{total} DA</span>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
        >
          {submitting ? 'Envoi…' : 'Confirmer la commande (paiement à la livraison/retrait)'}
        </button>
      </form>
    </div>
  )
}
