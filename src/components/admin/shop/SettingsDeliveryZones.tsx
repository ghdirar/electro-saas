import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Zone = Database['public']['Tables']['delivery_zones']['Row']

export default function SettingsDeliveryZones({ shopId }: { shopId: string }) {
  const [zones, setZones] = useState<Zone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ wilaya_code: '', wilaya_name_fr: '', wilaya_name_ar: '', price_da: '', free_above_da: '' })

  function load() {
    setLoading(true)
    supabase
      .from('delivery_zones')
      .select('*')
      .eq('shop_id', shopId)
      .order('wilaya_code')
      .then(({ data, error: fetchError }) => {
        if (fetchError) setError(fetchError.message)
        setZones(data ?? [])
        setLoading(false)
      })
  }

  useEffect(load, [shopId])

  async function addZone() {
    setError(null)
    const { error: insertError } = await supabase.from('delivery_zones').insert({
      shop_id: shopId,
      wilaya_code: form.wilaya_code,
      wilaya_name_fr: form.wilaya_name_fr,
      wilaya_name_ar: form.wilaya_name_ar,
      price_da: parseInt(form.price_da, 10) || 0,
      ...(form.free_above_da ? { free_above_da: parseInt(form.free_above_da, 10) } : {}),
    })
    if (insertError) {
      setError(insertError.message)
      return
    }
    setForm({ wilaya_code: '', wilaya_name_fr: '', wilaya_name_ar: '', price_da: '', free_above_da: '' })
    load()
  }

  async function removeZone(id: string) {
    const { error: deleteError } = await supabase.from('delivery_zones').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else load()
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>

  return (
    <div className="max-w-xl">
      <p className="mb-3 text-sm text-slate-500">Tarifs de livraison par wilaya.</p>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <table className="mb-4 w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="pb-1">Code</th>
            <th className="pb-1">Wilaya (FR)</th>
            <th className="pb-1">Prix DA</th>
            <th className="pb-1">Gratuit au-delà de</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {zones.map((z) => (
            <tr key={z.id} className="border-t border-slate-100">
              <td className="py-1">{z.wilaya_code}</td>
              <td className="py-1">{z.wilaya_name_fr}</td>
              <td className="py-1">{z.price_da} DA</td>
              <td className="py-1">{z.free_above_da ? `${z.free_above_da} DA` : '-'}</td>
              <td className="py-1">
                <button onClick={() => removeZone(z.id)} className="text-red-600">
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-wrap items-end gap-2 rounded-md border border-slate-200 p-3">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Code</span>
          <input
            value={form.wilaya_code}
            onChange={(e) => setForm({ ...form, wilaya_code: e.target.value })}
            className="w-16 rounded-md border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Nom (FR)</span>
          <input
            value={form.wilaya_name_fr}
            onChange={(e) => setForm({ ...form, wilaya_name_fr: e.target.value })}
            className="rounded-md border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Nom (AR)</span>
          <input
            value={form.wilaya_name_ar}
            onChange={(e) => setForm({ ...form, wilaya_name_ar: e.target.value })}
            dir="rtl"
            className="rounded-md border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Prix DA</span>
          <input
            type="number"
            value={form.price_da}
            onChange={(e) => setForm({ ...form, price_da: e.target.value })}
            className="w-24 rounded-md border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Gratuit au-delà</span>
          <input
            type="number"
            value={form.free_above_da}
            onChange={(e) => setForm({ ...form, free_above_da: e.target.value })}
            className="w-28 rounded-md border border-slate-300 px-2 py-1"
          />
        </label>
        <button onClick={addZone} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white">
          Ajouter
        </button>
      </div>
    </div>
  )
}
