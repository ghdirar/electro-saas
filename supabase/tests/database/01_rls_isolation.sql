-- RLS isolation: owner of shop A must never see shop B's data, and vice
-- versa. A technician only ever gets access to repairs, never products,
-- customers or orders. The super admin sees shops but NOT customer data.
-- Relies on fixtures inserted in 00_setup.sql.
begin;

select plan(13);

-- Owner A sees only shop A.
select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select is(
  (select count(*) from public.shops)::int, 1,
  'owner A sees exactly their own shop'
);
select is(
  (select slug from public.shops limit 1), 'shop-a',
  'owner A''s visible shop is shop-a'
);
select is(
  (select count(*) from public.products)::int, 1,
  'owner A sees only shop A products'
);
select is(
  (select count(*) from public.customers)::int, 1,
  'owner A sees only shop A customers'
);

-- Owner A cannot write into shop B.
select throws_ok(
  $$ insert into public.customers (shop_id, name, phone)
     values ('00000000-0000-0000-0000-0000000b0001', 'Hack', '0000000000') $$,
  '42501',
  null,
  'owner A cannot insert a customer into shop B (RLS blocks it)'
);

-- Technician on shop A: repairs only, nothing else.
select test_as('00000000-0000-0000-0000-00000000a002'::uuid);

select is(
  (select count(*) from public.repair_tickets)::int, 1,
  'the technician sees shop A''s repair ticket'
);
select is(
  (select count(*) from public.products)::int, 0,
  'the technician sees no products at all'
);
select is(
  (select count(*) from public.customers)::int, 0,
  'the technician sees no customers at all'
);
select is(
  (select count(*) from public.orders)::int, 0,
  'the technician sees no orders at all'
);

-- Owner B sees only shop B.
select test_as('00000000-0000-0000-0000-00000000b001'::uuid);

select is(
  (select count(*) from public.shops)::int, 1,
  'owner B sees exactly their own shop'
);
select is(
  (select slug from public.shops limit 1), 'shop-b',
  'owner B''s visible shop is shop-b'
);

-- Super admin sees both shops, but not their customers (no bypass granted
-- on business-data tables).
select test_as('00000000-0000-0000-0000-00000000c001'::uuid);

select is(
  (select count(*) from public.shops where slug in ('shop-a', 'shop-b'))::int, 2,
  'super admin sees both fixture shops'
);
select is(
  (select count(*) from public.customers)::int, 0,
  'super admin does NOT see shops'' customer data'
);

reset role;

select * from finish();
rollback;
