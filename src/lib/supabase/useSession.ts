import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './client'

export type ShopMembership = {
  shop_id: string
  role: 'owner' | 'manager' | 'vendeur' | 'technicien'
}

export type SessionInfo = {
  loading: boolean
  session: Session | null
  isSuperAdmin: boolean
  memberships: ShopMembership[]
}

/** Current auth session plus this user's platform role (super admin and/or shop memberships). */
export function useSession(): SessionInfo {
  const [info, setInfo] = useState<SessionInfo>({
    loading: true,
    session: null,
    isSuperAdmin: false,
    memberships: [],
  })

  useEffect(() => {
    let cancelled = false

    async function loadRoles(session: Session | null) {
      if (!session) {
        if (!cancelled) setInfo({ loading: false, session: null, isSuperAdmin: false, memberships: [] })
        return
      }

      const [superAdminResult, membershipsResult] = await Promise.all([
        supabase.from('super_admins').select('user_id').eq('user_id', session.user.id).maybeSingle(),
        supabase.from('shop_members').select('shop_id, role').eq('user_id', session.user.id),
      ])

      if (cancelled) return
      setInfo({
        loading: false,
        session,
        isSuperAdmin: superAdminResult.data !== null,
        memberships: membershipsResult.data ?? [],
      })
    }

    supabase.auth.getSession().then(({ data }) => loadRoles(data.session))

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setInfo((prev) => ({ ...prev, loading: true }))
      loadRoles(session)
    })

    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [])

  return info
}
