import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Hours = Database['public']['Tables']['shop_opening_hours']['Row']

const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function SettingsHours({ shopId }: { shopId: string }) {
  const [rows, setRows] = useState<Record<number, Partial<Hours>>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    supabase
      .from('shop_opening_hours')
      .select('*')
      .eq('shop_id', shopId)
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) setError(fetchError.message)
        const byWeekday: Record<number, Partial<Hours>> = {}
        for (let d = 0; d < 7; d++) {
          byWeekday[d] = data?.find((r) => r.weekday === d) ?? {
            weekday: d,
            is_closed: true,
            open_time: '09:00',
            close_time: '18:00',
          }
        }
        setRows(byWeekday)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shopId])

  function update(weekday: number, patch: Partial<Hours>) {
    setRows((prev) => ({ ...prev, [weekday]: { ...prev[weekday], ...patch } }))
  }

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)

    const payload = Object.values(rows).map((r) => ({
      shop_id: shopId,
      weekday: r.weekday as number,
      is_closed: r.is_closed,
      open_time: r.is_closed ? null : r.open_time,
      close_time: r.is_closed ? null : r.close_time,
    }))

    const { error: upsertError } = await supabase.from('shop_opening_hours').upsert(payload, { onConflict: 'shop_id,weekday' })

    setSaving(false)
    if (upsertError) setError(upsertError.message)
    else setSaved(true)
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>

  return (
    <div className="max-w-lg space-y-2">
      {WEEKDAYS.map((label, weekday) => {
        const row = rows[weekday] ?? {}
        return (
          <div key={weekday} className="flex items-center gap-3 rounded-md border border-slate-200 px-3 py-2 text-sm">
            <span className="w-24 shrink-0">{label}</span>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={!row.is_closed}
                onChange={(e) => update(weekday, { is_closed: !e.target.checked })}
              />
              Ouvert
            </label>
            {!row.is_closed && (
              <>
                <input
                  type="time"
                  value={row.open_time ?? '09:00'}
                  onChange={(e) => update(weekday, { open_time: e.target.value })}
                  className="rounded-md border border-slate-300 px-2 py-1"
                />
                <span>-</span>
                <input
                  type="time"
                  value={row.close_time ?? '18:00'}
                  onChange={(e) => update(weekday, { close_time: e.target.value })}
                  className="rounded-md border border-slate-300 px-2 py-1"
                />
              </>
            )}
          </div>
        )
      })}

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-600">Enregistré.</p>}

      <button
        onClick={save}
        disabled={saving}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </div>
  )
}
