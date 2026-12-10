-- Public storefront RPCs: anonymous visitors see only a published product
-- from an active shop, never a draft, a suspended shop, or any internal
-- field (IMEI, cost price, source seller...). Relies on 00_setup.sql
-- fixtures (shop-a active with one published product).
begin;

select plan(8);

set local role anon;

select is(
  (select count(*) from public.public_get_shop('shop-a'))::int, 1,
  'an anonymous visitor can look up an active shop by slug'
);

select is(
  (select count(*) from public.public_get_shop('shop-b-does-not-exist'))::int, 0,
  'an unknown slug returns nothing'
);

select is(
  (
    select count(*) from public.public_list_products(
      '00000000-0000-0000-0000-0000000a0001'::uuid
    )
  )::int, 1,
  'the published product is visible to an anonymous visitor'
);

reset role;

select throws_ok(
  $$ update public.products set condition_rating = 11
     where id = '00000000-0000-0000-0000-00000a0d0001' $$,
  '23514',
  null,
  'a condition_rating outside 1-10 is rejected by the check constraint'
);

update public.products set condition_rating = 8
  where id = '00000000-0000-0000-0000-00000a0d0001';

set local role anon;

select is(
  (select condition_rating::int from public.public_get_product(
    '00000000-0000-0000-0000-0000000a0001'::uuid, 'produit-a'
  )),
  8,
  'public_get_product exposes the product condition_rating'
);

reset role;

-- Suspend shop-a and unpublish its product; both must disappear from the
-- public RPCs (as postgres, which bypasses RLS, so these writes succeed
-- regardless of the table-level policies exercised elsewhere).
update public.shops set status = 'suspended' where slug = 'shop-a';
update public.products set is_published = false
  where id = '00000000-0000-0000-0000-00000a0d0001';

set local role anon;

select is(
  (select count(*) from public.public_get_shop('shop-a'))::int, 0,
  'a suspended shop is no longer visible publicly'
);

select is(
  (
    select count(*) from public.public_list_products(
      '00000000-0000-0000-0000-0000000a0001'::uuid
    )
  )::int, 0,
  'an unpublished product is no longer visible publicly'
);

select is_empty(
  $$ select 1 from information_schema.routines
     where routine_schema = 'public' and routine_name = 'public_list_products'
       and routine_definition ilike '%imei%' $$,
  'the public product-listing RPC never references the imei column'
);

reset role;

select * from finish();
rollback;
