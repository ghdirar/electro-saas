-- Phase 3: shop invitations (owner/staff signup linking), default-category
-- seeding per shop type, and SECURITY DEFINER RPCs for the super-admin area
-- (create shop, suspend/reactivate, record a subscription payment). Every
-- RPC checks is_super_admin() itself and writes to admin_audit_log, so the
-- super-admin area never needs the service_role key.

alter table public.categories
  add column default_shop_types public.shop_type[];

insert into public.categories (slug, name_fr, name_ar, sort_order, default_shop_types) values
  ('telephones', 'Téléphones', 'هواتف', 10, array['telephones', 'mixte']::public.shop_type[]),
  ('tablettes', 'Tablettes', 'أجهزة لوحية', 20, array['telephones', 'mixte']::public.shop_type[]),
  ('ordinateurs', 'Ordinateurs', 'حواسيب', 30, array['informatique', 'mixte']::public.shop_type[]),
  ('consoles', 'Consoles', 'أجهزة ألعاب', 40, array['informatique', 'mixte']::public.shop_type[]),
  ('accessoires', 'Accessoires', 'إكسسوارات', 50, null),
  ('reparation', 'Réparation', 'إصلاح', 60, array['accessoires_reparation', 'mixte']::public.shop_type[])
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Invitations: a super admin invites a shop owner, or a shop owner invites
-- staff, by email, before that person has an account. When they sign up,
-- handle_new_user() links matching invitations into shop_members.
-- ---------------------------------------------------------------------

create table public.shop_invitations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  email text not null,
  role public.shop_member_role not null,
  invited_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);

create index shop_invitations_email_idx on public.shop_invitations (lower(email)) where consumed_at is null;

alter table public.shop_invitations enable row level security;

create policy shop_invitations_select on public.shop_invitations for select
  using (public.is_super_admin() or public.is_shop_staff(shop_id));

create policy shop_invitations_insert on public.shop_invitations for insert
  with check (public.is_super_admin() or public.shop_role(shop_id) = 'owner');

create policy shop_invitations_delete on public.shop_invitations for delete
  using (public.is_super_admin() or public.shop_role(shop_id) = 'owner');

grant select, insert, delete on public.shop_invitations to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.shop_members (shop_id, user_id, role)
  select i.shop_id, new.id, i.role
  from public.shop_invitations i
  where i.consumed_at is null and lower(i.email) = lower(new.email)
  on conflict (shop_id, user_id) do nothing;

  update public.shop_invitations
  set consumed_at = now()
  where consumed_at is null and lower(email) = lower(new.email);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Super-admin RPCs. Each checks is_super_admin() itself (defense in depth:
-- callable by any authenticated user, but raises insufficient_privilege
-- otherwise) and logs to admin_audit_log, so the client never needs to
-- orchestrate multi-table writes or hold the service_role key.
-- ---------------------------------------------------------------------

create or replace function public.create_shop(
  p_slug text,
  p_name text,
  p_shop_type public.shop_type,
  p_owner_email text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'only a super admin can create a shop' using errcode = '42501';
  end if;

  insert into public.shops (slug, name, shop_type)
  values (p_slug, p_name, p_shop_type)
  returning id into v_shop_id;

  insert into public.shop_categories (shop_id, category_id)
  select v_shop_id, c.id
  from public.categories c
  where c.default_shop_types is null or p_shop_type = any(c.default_shop_types);

  insert into public.shop_invitations (shop_id, email, role, invited_by)
  values (v_shop_id, lower(p_owner_email), 'owner', auth.uid());

  insert into public.admin_audit_log (actor_user_id, action, target_shop_id, details)
  values (auth.uid(), 'create_shop', v_shop_id, jsonb_build_object('owner_email', lower(p_owner_email)));

  return v_shop_id;
end;
$$;

grant execute on function public.create_shop(text, text, public.shop_type, text) to authenticated;

create or replace function public.set_shop_status(p_shop_id uuid, p_status public.shop_status)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'only a super admin can change a shop''s status' using errcode = '42501';
  end if;

  update public.shops set status = p_status, updated_at = now() where id = p_shop_id;

  insert into public.admin_audit_log (actor_user_id, action, target_shop_id, details)
  values (auth.uid(), 'set_shop_status', p_shop_id, jsonb_build_object('status', p_status));
end;
$$;

grant execute on function public.set_shop_status(uuid, public.shop_status) to authenticated;

create or replace function public.record_subscription_payment(
  p_shop_id uuid,
  p_paid_until date,
  p_amount_da integer default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'only a super admin can record a subscription payment' using errcode = '42501';
  end if;

  insert into public.subscriptions (shop_id, paid_until, amount_da, recorded_by, note)
  values (p_shop_id, p_paid_until, p_amount_da, auth.uid(), p_note);

  update public.shops set subscription_paid_until = p_paid_until, updated_at = now() where id = p_shop_id;

  insert into public.admin_audit_log (actor_user_id, action, target_shop_id, details)
  values (auth.uid(), 'record_subscription_payment', p_shop_id,
    jsonb_build_object('paid_until', p_paid_until, 'amount_da', p_amount_da));
end;
$$;

grant execute on function public.record_subscription_payment(uuid, date, integer, text) to authenticated;
