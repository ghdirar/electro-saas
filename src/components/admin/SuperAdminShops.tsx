import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import type { Database } from '../../lib/database.types'

type Shop = Database['public']['Tables']['shops']['Row']
type ShopType = Database['public']['Enums']['shop_type']

const SHOP_TYPES: { value: ShopType; label: string }[] = [
  { value: 'telephones', label: 'Téléphones' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'mixte', label: 'Mixte' },
  { value: 'accessoires_reparation', label: 'Accessoires & réparation' },
]

export default function SuperAdminShops() {
  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ slug: '', name: '', shop_type: 'mixte' as ShopType, owner_email: '' })

  async function refresh() {
    setLoading(true)
    const { data, error: fetchError } = await supabase
      .from('shops')
      .select('*')
      .order('created_at', { ascending: false })
    if (fetchError) setError(fetchError.message)
    setShops(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setError(null)

    const { error: rpcError } = await supabase.rpc('create_shop', {
      p_slug: form.slug,
      p_name: form.name,
      p_shop_type: form.shop_type,
      p_owner_email: form.owner_email,
    })

    setCreating(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    setForm({ slug: '', name: '', shop_type: 'mixte', owner_email: '' })
    refresh()
  }

  async function toggleStatus(shop: Shop) {
    const next = shop.status === 'active' ? 'suspended' : 'active'
    const { error: rpcError } = await supabase.rpc('set_shop_status', {
      p_shop_id: shop.id,
      p_status: next,
    })
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    refresh()
  }

  async function updateSubscription(shop: Shop, paidUntil: string) {
    if (!paidUntil) return
    const { error: rpcError } = await supabase.rpc('record_subscription_payment', {
      p_shop_id: shop.id,
      p_paid_until: paidUntil,
    })
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    refresh()
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-xl font-bold text-slate-900">Magasins</h1>

      <form onSubmit={handleCreate} className="mt-6 grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-4">
        <input
          required
          placeholder="slug (ex: mon-magasin)"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          className="col-span-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Nom du magasin"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="col-span-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={form.shop_type}
          onChange={(e) => setForm({ ...form, shop_type: e.target.value as ShopType })}
          className="col-span-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          {SHOP_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <input
          required
          type="email"
          placeholder="Email du propriétaire"
          value={form.owner_email}
          onChange={(e) => setForm({ ...form, owner_email: e.target.value })}
          className="col-span-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={creating}
          className="col-span-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {creating ? 'Création…' : 'Créer le magasin'}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <table className="mt-6 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2">Magasin</th>
            <th>Type</th>
            <th>Statut</th>
            <th>Abonnement payé jusqu'au</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {shops.map((shop) => (
            <tr key={shop.id} className="border-b border-slate-100">
              <td className="py-2">
                {shop.name} <span className="text-slate-400">/{shop.slug}</span>
              </td>
              <td>{shop.shop_type}</td>
              <td>
                <span
                  className={shop.status === 'active' ? 'text-green-700' : 'text-red-600'}
                >
                  {shop.status === 'active' ? 'actif' : 'suspendu'}
                </span>
              </td>
              <td>
                <input
                  type="date"
                  defaultValue={shop.subscription_paid_until ?? ''}
                  onBlur={(e) => updateSubscription(shop, e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                />
              </td>
              <td>
                <button
                  onClick={() => toggleStatus(shop)}
                  className="text-sm text-blue-600 underline"
                >
                  {shop.status === 'active' ? 'Suspendre' : 'Réactiver'}
                </button>
              </td>
            </tr>
          ))}
          {!loading && shops.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-slate-400">
                Aucun magasin pour l'instant.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
