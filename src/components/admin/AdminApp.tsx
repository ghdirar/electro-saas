import { useEffect } from 'react'
import { useSession } from '../../lib/supabase/useSession'
import { supabase } from '../../lib/supabase/client'
import SuperAdminShops from './SuperAdminShops'

export default function AdminApp() {
  const { loading, session, isSuperAdmin, memberships } = useSession()

  useEffect(() => {
    if (!loading && !session) {
      window.location.href = '/admin/login'
    }
  }, [loading, session])

  if (loading || !session) {
    return <p className="p-8 text-center text-slate-400">Chargement…</p>
  }

  if (isSuperAdmin) {
    return (
      <div>
        <TopBar email={session.user.email ?? ''} />
        <SuperAdminShops />
      </div>
    )
  }

  if (memberships.length > 0) {
    return (
      <div>
        <TopBar email={session.user.email ?? ''} />
        <div className="mx-auto max-w-4xl px-4 py-8">
          <h1 className="text-xl font-bold text-slate-900">Tableau de bord</h1>
          <p className="mt-2 text-sm text-slate-500">
            Rôle : {memberships[0].role} — le reste de l'espace magasin arrive dans une prochaine phase.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <TopBar email={session.user.email ?? ''} />
      <p className="p-8 text-center text-slate-400">
        Aucun accès pour l'instant. Contactez l'administrateur de votre magasin.
      </p>
    </div>
  )
}

function TopBar({ email }: { email: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
      <span className="text-sm text-slate-500">{email}</span>
      <button
        onClick={async () => {
          await supabase.auth.signOut()
          window.location.href = '/admin/login'
        }}
        className="text-sm text-slate-500 underline"
      >
        Déconnexion
      </button>
    </div>
  )
}
