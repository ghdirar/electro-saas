import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'

type SalesDay = { day: string; orders_count: number; orders_total_da: number; counter_sales_count: number; counter_sales_total_da: number }
type TopProduct = { product_id: string; name: string; view_count: number; sold_qty: number; revenue_da: number }
type Margin = { revenue_da: number; cost_da: number; margin_da: number; units_counted: number }
type CategoryStat = { category_id: string; category_name: string; qty: number; revenue_da: number }
type RequestStats = { trade_ins_count: number; trade_ins_by_status: Record<string, number>; repairs_count: number; repairs_by_status: Record<string, number> }
type Conversion = { total_orders: number; confirmed_orders: number; conversion_rate: number }
type CashRegister = { sales_count: number; total_da: number; discount_da: number }

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function daysAgoIso(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

export default function StatsPanel({ shopId }: { shopId: string }) {
  const [from, setFrom] = useState(daysAgoIso(30))
  const [to, setTo] = useState(todayIso())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [sales, setSales] = useState<SalesDay[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [margin, setMargin] = useState<Margin | null>(null)
  const [categories, setCategories] = useState<CategoryStat[]>([])
  const [requests, setRequests] = useState<RequestStats | null>(null)
  const [conversion, setConversion] = useState<Conversion | null>(null)
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([
      supabase.rpc('shop_stats_sales', { p_shop_id: shopId, p_from: from, p_to: to }),
      supabase.rpc('shop_stats_top_products', { p_shop_id: shopId, p_from: from, p_to: to, p_limit: 10 }),
      supabase.rpc('shop_stats_margin', { p_shop_id: shopId, p_from: from, p_to: to }),
      supabase.rpc('shop_stats_categories', { p_shop_id: shopId, p_from: from, p_to: to }),
      supabase.rpc('shop_stats_requests', { p_shop_id: shopId, p_from: from, p_to: to }),
      supabase.rpc('shop_stats_conversion', { p_shop_id: shopId, p_from: from, p_to: to }),
      supabase.rpc('shop_cash_register_today', { p_shop_id: shopId }),
    ]).then(([s, tp, m, c, r, cv, cr]) => {
      if (cancelled) return
      const firstError = [s, tp, m, c, r, cv, cr].find((res) => res.error)?.error
      if (firstError) setError(firstError.message)

      setSales((s.data as SalesDay[]) ?? [])
      setTopProducts((tp.data as TopProduct[]) ?? [])
      setMargin((m.data as Margin[])?.[0] ?? null)
      setCategories((c.data as CategoryStat[]) ?? [])
      setRequests((r.data as RequestStats[])?.[0] ?? null)
      setConversion((cv.data as Conversion[])?.[0] ?? null)
      setCashRegister((cr.data as CashRegister[])?.[0] ?? null)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [shopId, from, to])

  const salesTotal = sales.reduce((sum, d) => sum + d.orders_total_da + d.counter_sales_total_da, 0)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2 text-sm">
        <label>
          <span className="mb-1 block text-slate-600">Du</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1" />
        </label>
        <label>
          <span className="mb-1 block text-slate-600">Au</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1" />
        </label>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-slate-400">Chargement…</p>
      ) : (
        <div className="space-y-6">
          <section className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <h3 className="mb-1 text-sm font-medium text-blue-900">Clôture de caisse du jour (espèces)</h3>
            <p className="text-xs text-blue-700">
              Ventes au comptoir uniquement — les commandes en ligne et les acomptes de réparation ne sont pas inclus.
            </p>
            <p className="mt-2 text-lg font-bold text-blue-900">
              {cashRegister?.total_da ?? 0} DA ({cashRegister?.sales_count ?? 0} ventes, {cashRegister?.discount_da ?? 0} DA de remises)
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-medium text-slate-700">Ventes sur la période ({salesTotal} DA)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="pb-1">Jour</th>
                    <th className="pb-1">Commandes</th>
                    <th className="pb-1">Total commandes</th>
                    <th className="pb-1">Ventes comptoir</th>
                    <th className="pb-1">Total comptoir</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((d) => (
                    <tr key={d.day} className="border-t border-slate-100">
                      <td className="py-1">{new Date(d.day).toLocaleDateString('fr-DZ')}</td>
                      <td className="py-1">{d.orders_count}</td>
                      <td className="py-1">{d.orders_total_da} DA</td>
                      <td className="py-1">{d.counter_sales_count}</td>
                      <td className="py-1">{d.counter_sales_total_da} DA</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-medium text-slate-700">Produits les plus vus / vendus</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-1">Produit</th>
                  <th className="pb-1">Vues</th>
                  <th className="pb-1">Vendus</th>
                  <th className="pb-1">Revenu</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p) => (
                  <tr key={p.product_id} className="border-t border-slate-100">
                    <td className="py-1">{p.name}</td>
                    <td className="py-1">{p.view_count}</td>
                    <td className="py-1">{p.sold_qty}</td>
                    <td className="py-1">{p.revenue_da} DA</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="mb-1 text-sm font-medium text-slate-700">Marge estimée</h3>
              <p className="mb-2 text-xs text-slate-400">
                Uniquement sur les articles d'occasion dont le prix d'achat est connu ({margin?.units_counted ?? 0} unités).
              </p>
              <p className="text-lg font-bold text-slate-900">{margin?.margin_da ?? 0} DA</p>
              <p className="text-xs text-slate-500">
                Revenu {margin?.revenue_da ?? 0} DA — Coût {margin?.cost_da ?? 0} DA
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="mb-1 text-sm font-medium text-slate-700">Taux de conversion des commandes</h3>
              <p className="text-lg font-bold text-slate-900">{conversion?.conversion_rate ?? 0}%</p>
              <p className="text-xs text-slate-500">
                {conversion?.confirmed_orders ?? 0} / {conversion?.total_orders ?? 0} commandes non annulées/retournées
              </p>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-medium text-slate-700">Répartition par catégorie</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-1">Catégorie</th>
                  <th className="pb-1">Quantité</th>
                  <th className="pb-1">Revenu</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.category_id} className="border-t border-slate-100">
                    <td className="py-1">{c.category_name}</td>
                    <td className="py-1">{c.qty}</td>
                    <td className="py-1">{c.revenue_da} DA</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="mb-1 text-sm font-medium text-slate-700">Demandes de reprise</h3>
              <p className="text-lg font-bold text-slate-900">{requests?.trade_ins_count ?? 0}</p>
              <p className="text-xs text-slate-500">
                {Object.entries(requests?.trade_ins_by_status ?? {})
                  .map(([status, count]) => `${status}: ${count}`)
                  .join(' · ')}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="mb-1 text-sm font-medium text-slate-700">Demandes de réparation</h3>
              <p className="text-lg font-bold text-slate-900">{requests?.repairs_count ?? 0}</p>
              <p className="text-xs text-slate-500">
                {Object.entries(requests?.repairs_by_status ?? {})
                  .map(([status, count]) => `${status}: ${count}`)
                  .join(' · ')}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
