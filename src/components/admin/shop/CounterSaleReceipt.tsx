import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Sale = Database['public']['Tables']['counter_sales']['Row'] & {
  customers: { name: string; phone: string } | null
}
type SaleItem = Database['public']['Tables']['counter_sale_items']['Row']
type Warranty = Database['public']['Tables']['warranties']['Row']

// A dedicated PDF library would be unnecessary weight for a single printable
// page - the browser's own "Print to PDF" covers it, same spirit as the
// hand-rolled CSV helper in Phase 4.
export default function CounterSaleReceipt({ saleId, onClose }: { saleId: string; onClose: () => void }) {
  const [sale, setSale] = useState<Sale | null>(null)
  const [items, setItems] = useState<SaleItem[]>([])
  const [warranties, setWarranties] = useState<Warranty[]>([])

  useEffect(() => {
    async function load() {
      const { data: saleData } = await supabase
        .from('counter_sales')
        .select('*, customers(name, phone)')
        .eq('id', saleId)
        .single()
      setSale(saleData as Sale | null)

      const { data: itemsData } = await supabase.from('counter_sale_items').select('*').eq('counter_sale_id', saleId)
      setItems(itemsData ?? [])

      if (saleData?.customer_id) {
        const { data: warrantyData } = await supabase
          .from('warranties')
          .select('*')
          .eq('customer_id', saleData.customer_id)
          .eq('created_at', saleData.created_at)
        setWarranties(warrantyData ?? [])
      }
    }
    load()
  }, [saleId])

  function warrantyFor(item: SaleItem) {
    return warranties.find((w) => w.product_unit_id === item.product_unit_id)
  }

  if (!sale) return null

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .receipt-print, .receipt-print * { visibility: visible; }
          .receipt-print { position: absolute; top: 0; left: 0; width: 100%; }
          .no-print { display: none; }
        }
      `}</style>

      <div className="no-print mb-3 flex gap-2">
        <button onClick={onClose} className="text-sm text-slate-500 underline">
          ← Retour
        </button>
        <button
          onClick={() => window.print()}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Imprimer / PDF
        </button>
      </div>

      <div className="receipt-print mx-auto max-w-md rounded-lg border border-slate-200 p-6 text-sm">
        <h2 className="mb-1 text-lg font-bold">Reçu de vente</h2>
        <p className="mb-4 text-slate-500">{new Date(sale.created_at).toLocaleString('fr-DZ')}</p>

        {sale.customers && (
          <p className="mb-4">
            Client : {sale.customers.name} — {sale.customers.phone}
          </p>
        )}

        <table className="mb-4 w-full text-left">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-1">Article</th>
              <th>Prix</th>
              <th>Qté</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const warranty = warrantyFor(it)
              return (
                <tr key={it.id} className="border-b border-slate-100">
                  <td className="py-1">
                    {it.name_snapshot}
                    {warranty && (
                      <>
                        <br />
                        <span className="text-xs text-slate-500">
                          Garantie {warranty.duration_months} mois (jusqu'au{' '}
                          {new Date(warranty.ends_at).toLocaleDateString('fr-DZ')})
                        </span>
                      </>
                    )}
                  </td>
                  <td>{it.unit_price_da} DA</td>
                  <td>{it.quantity}</td>
                  <td>{it.line_total_da} DA</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <p className="mb-1">Sous-total : {sale.subtotal_da} DA</p>
        {sale.discount_da > 0 && <p className="mb-1">Remise : -{sale.discount_da} DA</p>}
        <p className="font-bold">Total : {sale.total_da} DA</p>
      </div>
    </div>
  )
}
