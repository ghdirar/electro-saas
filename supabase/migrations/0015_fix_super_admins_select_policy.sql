-- Bug found while testing the super admin login flow in the browser:
-- `super_admins` has RLS enabled (0003_rls.sql) but no SELECT policy at
-- all, so the direct client-side read in `useSession.ts`
-- (`supabase.from('super_admins').select('user_id').eq('user_id', ...)`)
-- always comes back empty for every user, super admin or not -- the exact
-- "no GRANT/policy -> silent empty result instead of an error" pitfall the
-- README's own troubleshooting table already warns about for a different
-- table. The `is_super_admin()` RPC itself was unaffected (SECURITY
-- DEFINER bypasses RLS), so pgTAP (which only ever calls the RPC) never
-- caught it, and this path isn't covered by the e2e suite either (documented
-- limitation: authenticated journeys aren't automated). Net effect: no super
-- admin could ever reach the super admin dashboard -- `/admin` always showed
-- "Aucun accès pour l'instant" for them.
create policy super_admins_select_self on public.super_admins
  for select using (user_id = auth.uid());
