import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import CounterSaleReceipt from './CounterSaleReceipt'

type ProductForSale = {
  id: string
  name: string
  condition: Database['public']['Enums']['product_condition']
  warranty_months: number
  product_variants: {
    id: string
    storage_gb: number | null
    ram_gb: number | null
    color: string | null
    price_da: number
    stock_quantity: number
    is_available: boolean
  }[]
  product_units: { id: string; imei: string; grade: string | null; sale_price_da: number; status: string }[]
}

type SaleLine = {
  key: string
  productId: string
  variantId: string | null
  productUnitId: string | null
  name: string
  unitPriceDa: number
  quantity: number
  maxQuantity: number
  warrantyMonths: number
  serial: string
}

type CounterSale = Database['public']['Tables']['counter_sales']['Row'] & {
  customers: { name: string; phone: string } | null
}

function variantLabel(v: ProductForSale['product_variants'][number]) {
  const parts = [v.storage_gb ? `${v.storage_gb}Go` : null, v.ram_gb ? `${v.ram_gb}Go RAM` : null, v.color].filter(
    Boolean,
  )
  return parts.length ? parts.join(' · ') : 'Standard'
}

export default function CounterSalePanel({ shopId }: { shopId: string }) {
  const [view, setView] = useState<'liste' | 'nouvelle'>('liste')
  const [sales, setSales] = useState<CounterSale[]>([])
  const [products, setProducts] = useState<ProductForSale[]>([])
  const [search, setSearch] = useState('')
  const [lines, setLines] = useState<SaleLine[]>([])
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [discountDa, setDiscountDa] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null)

  async function refreshSales() {
    const { data, error: salesError } = await supabase
      .from('counter_sales')
      .select('*, customers(name, phone)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
    if (salesError) setError(salesError.message)
    setSales(data ?? [])
  }

  async function loadProducts() {
    const { data, error: productsError } = await supabase
      .from('products')
      .select('id, name, condition, warranty_months, product_variants(*), product_units(*)')
      .eq('shop_id', shopId)
      .order('name')
    if (productsError) setError(productsError.message)
    setProducts((data as ProductForSale[]) ?? [])
  }

  useEffect(() => {
    refreshSales()
    loadProducts()
    setView('liste')
    resetForm()
  }, [shopId])

  function resetForm() {
    setLines([])
    setCustomerName('')
    setCustomerPhone('')
    setDiscountDa(0)
    setError(null)
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8)
  }, [search, products])

  function addVariantLine(product: ProductForSale, variant: ProductForSale['product_variants'][number]) {
    if (lines.some((l) => l.variantId === variant.id)) return
    setLines((prev) => [
      ...prev,
      {
        key: variant.id,
        productId: product.id,
        variantId: variant.id,
        productUnitId: null,
        name: `${product.name} (${variantLabel(variant)})`,
        unitPriceDa: variant.price_da,
        quantity: 1,
        maxQuantity: variant.stock_quantity,
        warrantyMonths: product.warranty_months,
        serial: '',
      },
    ])
    setSearch('')
  }

  function addUnitLine(product: ProductForSale, unit: ProductForSale['product_units'][number]) {
    if (lines.some((l) => l.productUnitId === unit.id)) return
    setLines((prev) => [
      ...prev,
      {
        key: unit.id,
        productId: product.id,
        variantId: null,
        productUnitId: unit.id,
        name: `${product.name} (occasion, ${unit.grade ?? 'état non précisé'})`,
        unitPriceDa: unit.sale_price_da,
        quantity: 1,
        maxQuantity: 1,
        warrantyMonths: product.warranty_months,
        serial: '',
      },
    ])
    setSearch('')
  }

  function updateQuantity(key: string, quantity: number) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, l.maxQuantity)) } : l)))
  }

  function updateSerial(key: string, serial: string) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, serial } : l)))
  }

  function removeLine(key: string) {
    setLines((prev) => prev.filter((l) => l.key !== key))
  }

  const subtotal = lines.reduce((sum, l) => sum + l.unitPriceDa * l.quantity, 0)
  const total = Math.max(0, subtotal - discountDa)

  async function submitSale() {
    if (lines.length === 0) {
      setError('Ajoutez au moins un article.')
      return
    }
    setSaving(true)
    setError(null)
    const { data, error: rpcError } = await supabase.rpc('shop_create_counter_sale', {
      p_shop_id: shopId,
      p_customer_name: customerName,
      p_customer_phone: customerPhone,
      p_discount_da: discountDa,
      p_items: lines.map((l) => ({
        variant_id: l.variantId,
        product_unit_id: l.productUnitId,
        quantity: l.quantity,
        serial: l.serial,
      })),
    })
    setSaving(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    await refreshSales()
    await loadProducts()
    setReceiptSaleId(data as string)
    resetForm()
    setView('liste')
  }

  if (receiptSaleId) {
    return <CounterSaleReceipt saleId={receiptSaleId} onClose={() => setReceiptSaleId(null)} />
  }

  if (view === 'liste') {
    return (
      <div>
        <button
          onClick={() => setView('nouvelle')}
          className="mb-3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Nouvelle vente
        </button>

        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2">Client</th>
              <th>Total</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="py-2">{s.customers?.name ?? 'Client de passage'}</td>
                <td>{s.total_da} DA</td>
                <td>{new Date(s.created_at).toLocaleString('fr-DZ')}</td>
                <td>
                  <button onClick={() => setReceiptSaleId(s.id)} className="text-sm text-blue-600 underline">
                    Reçu
                  </button>
                </td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-400">
                  Aucune vente au comptoir pour l'instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div>
      <button onClick={() => setView('liste')} className="mb-3 text-sm text-slate-500 underline">
        ← Retour
      </button>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <div className="mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un produit à ajouter…"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        {filteredProducts.length > 0 && (
          <div className="mt-1 rounded-md border border-slate-200 bg-white text-sm shadow-sm">
            {filteredProducts.map((p) => (
              <div key={p.id} className="border-b border-slate-100 p-2 last:border-b-0">
                <p className="mb-1 font-medium">{p.name}</p>
                {p.condition === 'occasion'
                  ? p.product_units
                      .filter((u) => u.status === 'en_stock')
                      .map((u) => (
                        <button
                          key={u.id}
                          onClick={() => addUnitLine(p, u)}
                          className="mr-2 mb-1 rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          {u.grade ?? 'occasion'} — {u.sale_price_da} DA
                        </button>
                      ))
                  : p.product_variants
                      .filter((v) => v.is_available && v.stock_quantity > 0)
                      .map((v) => (
                        <button
                          key={v.id}
                          onClick={() => addVariantLine(p, v)}
                          className="mr-2 mb-1 rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          {variantLabel(v)} — {v.price_da} DA ({v.stock_quantity} dispo)
                        </button>
                      ))}
                {p.condition === 'occasion' && p.product_units.filter((u) => u.status === 'en_stock').length === 0 && (
                  <p className="text-xs text-slate-400">Aucune unité disponible.</p>
                )}
                {p.condition !== 'occasion' &&
                  p.product_variants.filter((v) => v.is_available && v.stock_quantity > 0).length === 0 && (
                    <p className="text-xs text-slate-400">Aucun stock disponible.</p>
                  )}
              </div>
            ))}
          </div>
        )}
      </div>

      <table className="mb-4 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2">Article</th>
            <th>Prix</th>
            <th>Qté</th>
            <th>Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.key} className="border-b border-slate-100">
              <td className="py-2">
                {l.name}
                {l.variantId && l.warrantyMonths > 0 && (
                  <input
                    value={l.serial}
                    onChange={(e) => updateSerial(l.key, e.target.value)}
                    placeholder="N° de série (optionnel, pour la garantie)"
                    className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                  />
                )}
              </td>
              <td>{l.unitPriceDa} DA</td>
              <td>
                {l.productUnitId ? (
                  1
                ) : (
                  <input
                    type="number"
                    min={1}
                    max={l.maxQuantity}
                    value={l.quantity}
                    onChange={(e) => updateQuantity(l.key, parseInt(e.target.value, 10) || 1)}
                    className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                  />
                )}
              </td>
              <td>{l.unitPriceDa * l.quantity} DA</td>
              <td>
                <button onClick={() => removeLine(l.key)} className="text-sm text-red-600 underline">
                  Retirer
                </button>
              </td>
            </tr>
          ))}
          {lines.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-slate-400">
                Aucun article ajouté.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium">Client (optionnel)</label>
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nom"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Téléphone"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-slate-400">
            Un certificat de garantie n'est créé que si un client est renseigné.
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium">Remise (DA)</label>
          <input
            type="number"
            min={0}
            value={discountDa}
            onChange={(e) => setDiscountDa(parseInt(e.target.value, 10) || 0)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <p className="mb-1 text-sm">Sous-total : {subtotal} DA</p>
      <p className="mb-3 font-bold">Total : {total} DA</p>

      <button
        onClick={submitSale}
        disabled={saving || lines.length === 0}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? 'Enregistrement…' : 'Enregistrer la vente'}
      </button>
    </div>
  )
}
