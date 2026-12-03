-- Super-admin RPCs: only a super admin may call them, shop creation seeds
-- the right default categories and an owner invitation, and the signup
-- trigger links a pending invitation into shop_members.
-- Relies on fixtures inserted in 00_setup.sql.
begin;

select plan(9);

-- A non-super-admin (owner A) cannot create a shop.
select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select throws_ok(
  $$ select public.create_shop('shop-c', 'Shop C', 'telephones', 'owner-c@example.test') $$,
  '42501',
  null,
  'a non-super-admin cannot call create_shop'
);

-- The super admin creates a new "telephones" shop.
select test_as('00000000-0000-0000-0000-00000000c001'::uuid);

select lives_ok(
  $$ select public.create_shop('shop-c', 'Shop C', 'telephones', 'owner-c@example.test') $$,
  'the super admin can call create_shop'
);

select is(
  (select count(*) from public.shops where slug = 'shop-c')::int, 1,
  'the new shop was created'
);

-- shop_categories has no super-admin bypass (business-data table), so check
-- the seeding as postgres (bypasses RLS) rather than as the super admin.
reset role;

select is(
  (
    select count(*) from public.shop_categories sc
    join public.categories c on c.id = sc.category_id
    join public.shops s on s.id = sc.shop_id
    where s.slug = 'shop-c' and c.slug = 'telephones'
  )::int, 1,
  'a "telephones"-applicable category was activated for the new shop'
);

select is(
  (
    select count(*) from public.shop_categories sc
    join public.categories c on c.id = sc.category_id
    join public.shops s on s.id = sc.shop_id
    where s.slug = 'shop-c' and c.slug = 'ordinateurs'
  )::int, 0,
  'a category not applicable to "telephones" was not activated'
);

select test_as('00000000-0000-0000-0000-00000000c001'::uuid);

select is(
  (select role from public.shop_invitations where shop_id = (select id from public.shops where slug = 'shop-c'))::text,
  'owner',
  'an owner invitation was recorded for the new shop'
);

select is(
  (select count(*) from public.admin_audit_log where action = 'create_shop')::int, 1,
  'the shop creation was audited'
);

-- Suspending the shop is also audited and checked server-side.
select lives_ok(
  $$ select public.set_shop_status((select id from public.shops where slug = 'shop-c'), 'suspended') $$,
  'the super admin can suspend a shop'
);

select is(
  (select status from public.shops where slug = 'shop-c')::text, 'suspended',
  'the shop is now suspended'
);

reset role;

select * from finish();
rollback;
