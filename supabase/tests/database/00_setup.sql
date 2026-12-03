-- Shared fixtures for the pgTAP suite: two shops with one owner each, a
-- technician on shop A, and a super admin, so tests can assert
-- cross-shop isolation and the technician's repairs-only restriction.
begin;

create extension if not exists pgtap with schema extensions;

select plan(1);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'owner-a@example.test'),
  ('00000000-0000-0000-0000-00000000a002', 'tech-a@example.test'),
  ('00000000-0000-0000-0000-00000000b001', 'owner-b@example.test'),
  ('00000000-0000-0000-0000-00000000c001', 'superadmin@example.test')
on conflict (id) do nothing;

insert into public.super_admins (user_id) values
  ('00000000-0000-0000-0000-00000000c001')
on conflict do nothing;

insert into public.shops (id, slug, name) values
  ('00000000-0000-0000-0000-0000000a0001', 'shop-a', 'Shop A'),
  ('00000000-0000-0000-0000-0000000b0001', 'shop-b', 'Shop B')
on conflict do nothing;

insert into public.shop_members (shop_id, user_id, role) values
  ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000000a001', 'owner'),
  ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000000a002', 'technicien'),
  ('00000000-0000-0000-0000-0000000b0001', '00000000-0000-0000-0000-00000000b001', 'owner')
on conflict do nothing;

-- 'telephones' is seeded by migration 0004_auth_super_admin.sql; look it up
-- rather than inserting a fixture row with a fixed id, to avoid colliding
-- with the real seed data's slug-uniqueness constraint.
insert into public.products (id, shop_id, category_id, slug, name, base_price_da, is_published)
select '00000000-0000-0000-0000-00000a0d0001'::uuid, '00000000-0000-0000-0000-0000000a0001'::uuid,
       c.id, 'produit-a', 'Produit A', 10000, true
from public.categories c where c.slug = 'telephones'
union all
select '00000000-0000-0000-0000-00000b0d0001'::uuid, '00000000-0000-0000-0000-0000000b0001'::uuid,
       c.id, 'produit-b', 'Produit B', 12000, true
from public.categories c where c.slug = 'telephones'
on conflict do nothing;

insert into public.customers (id, shop_id, name, phone) values
  ('00000000-0000-0000-0000-00000a0c0001', '00000000-0000-0000-0000-0000000a0001', 'Client A', '0550000001'),
  ('00000000-0000-0000-0000-00000b0c0001', '00000000-0000-0000-0000-0000000b0001', 'Client B', '0550000002')
on conflict do nothing;

insert into public.repair_tickets (id, shop_id, customer_id, device_brand, device_model, issue_description) values
  ('00000000-0000-0000-0000-00000a0e0001', '00000000-0000-0000-0000-0000000a0001',
   '00000000-0000-0000-0000-00000a0c0001', 'Samsung', 'Galaxy S21', 'Écran cassé')
on conflict do nothing;

create or replace function test_as(p_user_id uuid) returns void as $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', p_user_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated')::text,
    true
  );
end;
$$ language plpgsql;

select ok(true, 'fixtures loaded');
select * from finish();

commit;
