import { useState } from 'react'
import type { ShopMembership } from '../../../lib/supabase/useSession'
import CategoriesPanel from './CategoriesPanel'
import ProductsPanel from './ProductsPanel'
import OrdersPanel from './OrdersPanel'
import CounterSalePanel from './CounterSalePanel'
import TradeInsPanel from './TradeInsPanel'
import RepairsPanel from './RepairsPanel'
import StatsPanel from './StatsPanel'
import SettingsPanel from './SettingsPanel'

const TABS = ['produits', 'categories', 'commandes', 'comptoir', 'reprises', 'reparations', 'statistiques', 'parametres'] as const
type Tab = (typeof TABS)[number]

export default function ShopDashboard({ memberships }: { memberships: ShopMembership[] }) {
  const [shopId, setShopId] = useState(memberships[0].shop_id)
  const [tab, setTab] = useState<Tab>('produits')
  const role = memberships.find((m) => m.shop_id === shopId)?.role

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Espace magasin</h1>
        {memberships.length > 1 && (
          <select
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm"
          >
            {memberships.map((m) => (
              <option key={m.shop_id} value={m.shop_id}>
                {m.shop_name}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav className="mb-4 flex gap-4 border-b border-slate-200 text-sm">
        <button
          onClick={() => setTab('produits')}
          className={tab === 'produits' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Produits
        </button>
        <button
          onClick={() => setTab('categories')}
          className={tab === 'categories' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Catégories
        </button>
        <button
          onClick={() => setTab('commandes')}
          className={tab === 'commandes' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Commandes
        </button>
        <button
          onClick={() => setTab('comptoir')}
          className={tab === 'comptoir' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Comptoir
        </button>
        <button
          onClick={() => setTab('reprises')}
          className={tab === 'reprises' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Reprises
        </button>
        <button
          onClick={() => setTab('reparations')}
          className={tab === 'reparations' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Réparations
        </button>
        <button
          onClick={() => setTab('statistiques')}
          className={tab === 'statistiques' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Statistiques
        </button>
        <button
          onClick={() => setTab('parametres')}
          className={tab === 'parametres' ? 'border-b-2 border-blue-600 pb-2 font-medium' : 'pb-2 text-slate-500'}
        >
          Paramètres
        </button>
      </nav>

      {tab === 'produits' && <ProductsPanel shopId={shopId} />}
      {tab === 'categories' && <CategoriesPanel shopId={shopId} />}
      {tab === 'commandes' && <OrdersPanel shopId={shopId} />}
      {tab === 'comptoir' && <CounterSalePanel shopId={shopId} />}
      {tab === 'reprises' && <TradeInsPanel shopId={shopId} />}
      {tab === 'reparations' && <RepairsPanel shopId={shopId} />}
      {tab === 'statistiques' && <StatsPanel shopId={shopId} />}
      {tab === 'parametres' && <SettingsPanel shopId={shopId} role={role} />}

      {role === 'technicien' && (
        <p className="mt-4 text-sm text-amber-600">
          Note : un compte technicien n'a normalement pas accès au catalogue — contactez le propriétaire du magasin.
        </p>
      )}
    </div>
  )
}
