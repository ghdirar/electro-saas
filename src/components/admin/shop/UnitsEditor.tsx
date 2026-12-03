import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import { isValidImei } from '../../../lib/imei'
import type { Database } from '../../../lib/database.types'

type Unit = Database['public']['Tables']['product_units']['Row']
type Grade = Database['public']['Enums']['product_grade']
type UnitStatus = Database['public']['Enums']['unit_status']

const GRADES: Grade[] = ['A', 'B', 'C']
const STATUSES: { value: UnitStatus; label: string }[] = [
  { value: 'en_stock', label: 'En stock' },
  { value: 'reserve', label: 'Réservé' },
  { value: 'vendu', label: 'Vendu' },
]

const emptyForm = {
  imei: '',
  grade: 'A' as Grade,
  battery_health_pct: '',
  sale_price_da: '',
}

/** Second-hand stock: one row per physical device (IMEI), unlike product_variants' quantities. */
export default function UnitsEditor({ shopId, productId }: { shopId: string; productId: string }) {
  const [units, setUnits] = useState<Unit[]>([])
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)

  async function refresh() {
    const { data, error: fetchError } = await supabase
      .from('product_units')
      .select('*')
      .eq('product_id', productId)
      .order('created_at')
    if (fetchError) setError(fetchError.message)
    setUnits(data ?? [])
  }

  useEffect(() => {
    refresh()
  }, [productId])

  async function addUnit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isValidImei(form.imei)) {
      setError("IMEI invalide (15 chiffres attendus, somme de contrôle Luhn incorrecte).")
      return
    }

    const { error: insertError } = await supabase.from('product_units').insert({
      shop_id: shopId,
      product_id: productId,
      imei: form.imei.replace(/\D/g, ''),
      grade: form.grade,
      battery_health_pct: form.battery_health_pct ? Number(form.battery_health_pct) : null,
      sale_price_da: Number(form.sale_price_da),
    })

    if (insertError) {
      setError(
        insertError.message.includes('product_units_shop_id_imei_key')
          ? 'Cet IMEI existe déjà pour ce magasin.'
          : insertError.message,
      )
      return
    }

    setForm(emptyForm)
    refresh()
  }

  async function updateStatus(unit: Unit, status: UnitStatus) {
    const { error: updateError } = await supabase.from('product_units').update({ status }).eq('id', unit.id)
    if (updateError) setError(updateError.message)
    else refresh()
  }

  async function removeUnit(unit: Unit) {
    if (!window.confirm(`Supprimer l'unité IMEI ${unit.imei} ?`)) return
    const { error: deleteError } = await supabase.from('product_units').delete().eq('id', unit.id)
    if (deleteError) setError(deleteError.message)
    else refresh()
  }

  return (
    <div className="mt-3 rounded-md border border-slate-200 p-3">
      <h3 className="mb-2 text-sm font-medium text-slate-700">Stock occasion (unités par IMEI)</h3>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-slate-500">
            <th>IMEI</th>
            <th>Grade</th>
            <th>Batterie</th>
            <th>Prix (DA)</th>
            <th>Statut</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {units.map((u) => (
            <tr key={u.id} className="border-t border-slate-100">
              <td className="font-mono">{u.imei}</td>
              <td>{u.grade ?? '—'}</td>
              <td>{u.battery_health_pct !== null ? `${u.battery_health_pct}%` : '—'}</td>
              <td>{u.sale_price_da}</td>
              <td>
                <select
                  value={u.status}
                  onChange={(e) => updateStatus(u, e.target.value as UnitStatus)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <button onClick={() => removeUnit(u)} className="text-sm text-red-600 underline">
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form onSubmit={addUnit} className="mt-2 flex flex-wrap gap-2">
        <input
          placeholder="IMEI (15 chiffres)"
          value={form.imei}
          onChange={(e) => setForm({ ...form, imei: e.target.value })}
          className="w-40 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <select
          value={form.grade}
          onChange={(e) => setForm({ ...form, grade: e.target.value as Grade })}
          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
        >
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          max={100}
          placeholder="Batterie %"
          value={form.battery_health_pct}
          onChange={(e) => setForm({ ...form, battery_health_pct: e.target.value })}
          className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <input
          required
          type="number"
          min={0}
          placeholder="Prix (DA)"
          value={form.sale_price_da}
          onChange={(e) => setForm({ ...form, sale_price_da: e.target.value })}
          className="w-28 rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
        <button type="submit" className="rounded-md bg-slate-800 px-3 py-1 text-sm text-white">
          Ajouter
        </button>
      </form>
    </div>
  )
}
