import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'

type Role = Database['public']['Enums']['shop_member_role']
type Invitation = Database['public']['Tables']['shop_invitations']['Row']

const ROLES: Role[] = ['owner', 'manager', 'vendeur', 'technicien']

// Members join auth.users for their email, which isn't exposed to the
// client via PostgREST normally - we only show the user_id here and let
// invitations (plain email text) carry the human-readable identity.
type Member = { user_id: string; role: Role }

export default function SettingsStaff({ shopId, isOwner }: { shopId: string; isOwner: boolean }) {
  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('vendeur')

  function load() {
    setLoading(true)
    Promise.all([
      supabase.from('shop_members').select('user_id, role').eq('shop_id', shopId),
      supabase.from('shop_invitations').select('*').eq('shop_id', shopId).is('consumed_at', null),
    ]).then(([membersResult, invitationsResult]) => {
      if (membersResult.error) setError(membersResult.error.message)
      setMembers(membersResult.data ?? [])
      setInvitations(invitationsResult.data ?? [])
      setLoading(false)
    })
  }

  useEffect(load, [shopId])

  async function invite() {
    setError(null)
    const { error: insertError } = await supabase.from('shop_invitations').insert({ shop_id: shopId, email, role })
    if (insertError) setError(insertError.message)
    else {
      setEmail('')
      load()
    }
  }

  async function cancelInvite(id: string) {
    const { error: deleteError } = await supabase.from('shop_invitations').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else load()
  }

  async function removeMember(userId: string) {
    const { error: deleteError } = await supabase.from('shop_members').delete().eq('shop_id', shopId).eq('user_id', userId)
    if (deleteError) setError(deleteError.message)
    else load()
  }

  async function changeRole(userId: string, newRole: Role) {
    const { error: updateError } = await supabase
      .from('shop_members')
      .update({ role: newRole })
      .eq('shop_id', shopId)
      .eq('user_id', userId)
    if (updateError) setError(updateError.message)
    else load()
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>

  return (
    <div className="max-w-xl">
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <h3 className="mb-2 text-sm font-medium text-slate-700">Membres</h3>
      <table className="mb-4 w-full text-sm">
        <tbody>
          {members.map((m) => (
            <tr key={m.user_id} className="border-t border-slate-100">
              <td className="py-1 font-mono text-xs text-slate-500">{m.user_id}</td>
              <td className="py-1">
                {isOwner ? (
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(m.user_id, e.target.value as Role)}
                    className="rounded-md border border-slate-300 px-2 py-1"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                ) : (
                  m.role
                )}
              </td>
              {isOwner && (
                <td className="py-1">
                  <button onClick={() => removeMember(m.user_id)} className="text-red-600">
                    Retirer
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {isOwner && (
        <>
          <h3 className="mb-2 text-sm font-medium text-slate-700">Invitations en attente</h3>
          <table className="mb-4 w-full text-sm">
            <tbody>
              {invitations.map((i) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="py-1">{i.email}</td>
                  <td className="py-1">{i.role}</td>
                  <td className="py-1">
                    <button onClick={() => cancelInvite(i.id)} className="text-red-600">
                      Annuler
                    </button>
                  </td>
                </tr>
              ))}
              {invitations.length === 0 && (
                <tr>
                  <td className="py-1 text-slate-400">Aucune invitation en attente.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex flex-wrap items-end gap-2 rounded-md border border-slate-200 p-3">
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-md border border-slate-300 px-2 py-1"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Rôle</span>
              <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="rounded-md border border-slate-300 px-2 py-1">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={invite} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white">
              Inviter
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            La personne doit créer un compte avec cette adresse email : elle rejoindra automatiquement l'équipe.
          </p>
        </>
      )}
    </div>
  )
}
