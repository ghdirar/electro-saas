-- shop_create_counter_sale(): same anti-oversell guarantee as online orders
-- (guarded UPDATE, not check-then-write), shop-staff only (checks
-- is_shop_staff itself since SECURITY DEFINER bypasses RLS), and automatic
-- warranty creation when the product has a warranty and a customer is on
-- the sale.
begin;

select plan(11);

update public.products set warranty_months = 12 where id = '00000000-0000-0000-0000-00000a0d0001';

insert into public.product_variants (id, product_id, price_da, stock_quantity)
values ('00000000-0000-0000-0000-00000a0f0002', '00000000-0000-0000-0000-00000a0d0001', 5000, 3);

insert into public.product_units (id, shop_id, product_id, imei, sale_price_da)
values (
  '00000000-0000-0000-0000-00000a0f0003', '00000000-0000-0000-0000-0000000a0001',
  '00000000-0000-0000-0000-00000a0d0001', '490154203237518', 8000
);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ select public.shop_create_counter_sale(
       '00000000-0000-0000-0000-0000000a0001', 'Client Comptoir', '0550000077', 1000,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0002', 'quantity', 2))
     ) $$,
  'a counter sale within available stock succeeds'
);

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0002')::int, 1,
  'stock was decremented by the sold quantity'
);

select is(
  (select total_da from public.counter_sales where shop_id = '00000000-0000-0000-0000-0000000a0001' order by created_at desc limit 1),
  5000 * 2 - 1000,
  'the sale total is subtotal minus the discount'
);

select is(
  (
    select count(*) from public.warranties w
    join public.customers c on c.id = w.customer_id
    where c.phone = '0550000077'
  )::int, 1,
  'a warranty was created automatically for the warrantied product, tied to the named customer'
);

select test_as('00000000-0000-0000-0000-00000000a002'::uuid);

select throws_ok(
  $$ select public.shop_create_counter_sale(
       '00000000-0000-0000-0000-0000000a0001', null, null, 0,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0002', 'quantity', 1))
     ) $$,
  '42501',
  null,
  'a technicien (excluded from is_shop_staff) cannot create a counter sale'
);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select throws_ok(
  $$ select public.shop_create_counter_sale(
       '00000000-0000-0000-0000-0000000a0001', null, null, 0,
       jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0002', 'quantity', 5))
     ) $$,
  '55000',
  null,
  'selling more than the remaining stock is rejected'
);

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0002')::int, 1,
  'a rejected sale leaves stock untouched'
);

select lives_ok(
  $$ select public.shop_create_counter_sale(
       '00000000-0000-0000-0000-0000000a0001', null, null, 0,
       jsonb_build_array(jsonb_build_object('product_unit_id', '00000000-0000-0000-0000-00000a0f0003'))
     ) $$,
  'selling a second-hand unit with no named customer succeeds'
);

select is(
  (select status from public.product_units where id = '00000000-0000-0000-0000-00000a0f0003')::text, 'vendu',
  'the unit is marked as sold'
);

select is(
  (
    select count(*) from public.stock_movements
    where product_unit_id = '00000000-0000-0000-0000-00000a0f0003' and movement_type = 'vente'
  )::int, 1,
  'the sale was logged automatically to stock_movements (existing Phase 5 trigger)'
);

select is(
  (select count(*) from public.warranties where product_unit_id = '00000000-0000-0000-0000-00000a0f0003')::int, 0,
  'no warranty is created when the sale has no named customer'
);

select * from finish();
rollback;
