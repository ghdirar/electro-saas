-- public_create_order(): the core guarantee is that stock is decremented
-- (or a unit reserved) by a guarded UPDATE, so a request for more than is
-- available updates zero rows and the whole order is rejected - never a
-- partial, oversold order. Also: idempotent retries, delivery fee lookup,
-- and the orders.status change being logged automatically.
begin;

select plan(11);

-- A variant with stock 3; ordering 2 succeeds and leaves stock at 1.
insert into public.product_variants (id, product_id, price_da, stock_quantity)
values ('00000000-0000-0000-0000-00000a0f0001', '00000000-0000-0000-0000-00000a0d0001', 5000, 3);

insert into public.delivery_zones (shop_id, wilaya_code, wilaya_name_fr, wilaya_name_ar, price_da)
values ('00000000-0000-0000-0000-0000000a0001', '16', 'Alger', 'الجزائر', 500);

set local role anon;

select is(
  (select count(*) from public.public_list_delivery_zones('00000000-0000-0000-0000-0000000a0001'))::int, 1,
  'an anonymous visitor can list the shop''s delivery zones'
);

select lives_ok(
  $$ select public.public_create_order(
       '00000000-0000-0000-0000-0000000a0001', 'Client Test', '0550000099', 'livraison',
       '16', '12 rue test', null,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0001', 'quantity', 2)),
       'idem-key-1'
     ) $$,
  'an order within available stock succeeds'
);

-- Verified as postgres: anon has no direct select grant on these tables
-- (public access only goes through the RPCs), so these reads just confirm
-- the RPC's internal (SECURITY DEFINER) side effects, not anon's own access.
reset role;

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0001')::int, 1,
  'stock was decremented by the ordered quantity'
);

select is(
  (select total_da from public.orders where idempotency_key = 'idem-key-1'),
  5000 * 2 + 500,
  'the order total is subtotal + the wilaya delivery fee'
);

set local role anon;

-- Ordering more than the remaining stock (1) must fail, and leave stock
-- untouched (no partial/oversold order).
select throws_ok(
  $$ select public.public_create_order(
       '00000000-0000-0000-0000-0000000a0001', 'Client Test', '0550000099', 'livraison',
       '16', '12 rue test', null,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0001', 'quantity', 5)),
       'idem-key-2'
     ) $$,
  '55000',
  null,
  'ordering more than the remaining stock is rejected'
);

reset role;

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0001')::int, 1,
  'a rejected order leaves stock untouched'
);

set local role anon;

-- Retrying the same idempotency key returns the same order without
-- decrementing stock again.
select lives_ok(
  $$ select public.public_create_order(
       '00000000-0000-0000-0000-0000000a0001', 'Client Test', '0550000099', 'livraison',
       '16', '12 rue test', null,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0001', 'quantity', 2)),
       'idem-key-1'
     ) $$,
  'retrying the same idempotency key does not raise'
);

reset role;

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0001')::int, 1,
  'retrying the same idempotency key does not decrement stock again'
);

select is(
  (select count(*) from public.orders where idempotency_key = 'idem-key-1')::int, 1,
  'retrying the same idempotency key creates no duplicate order'
);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ update public.orders set status = 'confirmee' where idempotency_key = 'idem-key-1' $$,
  'shop staff can change an order''s status directly'
);

select is(
  (
    select count(*) from public.order_status_history h
    join public.orders o on o.id = h.order_id
    where o.idempotency_key = 'idem-key-1' and h.status = 'confirmee'
  )::int, 1,
  'the status change was logged automatically'
);

reset role;

select * from finish();
rollback;
