-- Phase 12 stats/cash-register RPCs: each is shop-staff-only (is_shop_staff
-- checked explicitly, since these are plain SECURITY INVOKER functions, not
-- SECURITY DEFINER) and scoped to the requesting shop only.
begin;

select plan(10);

insert into public.product_variants (id, product_id, price_da, stock_quantity)
values ('00000000-0000-0000-0000-00000a0f0006', '00000000-0000-0000-0000-00000a0d0001', 5000, 3);

insert into public.product_units (id, shop_id, product_id, imei, purchase_price_da, sale_price_da)
values (
  '00000000-0000-0000-0000-00000a0f0007', '00000000-0000-0000-0000-0000000a0001',
  '00000000-0000-0000-0000-00000a0d0001', '490154203237518', 3000, 8000
);

set local role anon;

select public.public_create_order(
  '00000000-0000-0000-0000-0000000a0001', 'Client Stats', '0550000098', 'retrait',
  null, null, null,
  jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0006', 'quantity', 1)),
  'idem-key-stats-1'
);

-- Checked here, before any test_as() call sets request.jwt.claims for the
-- rest of the transaction (that GUC - not the SQL role - is what auth.uid()
-- reads, so an anon check done AFTER a test_as() call would silently see
-- the previous user's claims instead of a real anonymous visitor).
select throws_ok(
  $$ select public.shop_stats_sales('00000000-0000-0000-0000-0000000a0001', current_date, current_date) $$,
  '42501',
  null,
  'an anonymous caller cannot read shop stats'
);

reset role;

select test_as('00000000-0000-0000-0000-00000000a001'::uuid); -- owner on shop A

select public.shop_create_counter_sale(
  '00000000-0000-0000-0000-0000000a0001', 'Client Comptoir Stats', '0550000097', 0,
  jsonb_build_array(jsonb_build_object('product_unit_id', '00000000-0000-0000-0000-00000a0f0007', 'quantity', 1))
);

select is(
  (
    select (orders_count, orders_total_da, counter_sales_count, counter_sales_total_da)
    from public.shop_stats_sales('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
  )::text,
  '(1,5000,1,8000)',
  'daily sales stats aggregate today''s orders and counter sales for the shop'
);

select is(
  (
    select sold_qty from public.shop_stats_top_products('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
    where product_id = '00000000-0000-0000-0000-00000a0d0001'
  )::int, 2,
  'top products combines quantities sold via orders and counter sales'
);

select is(
  (
    select (revenue_da, cost_da, margin_da, units_counted)
    from public.shop_stats_margin('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
  )::text,
  '(8000,3000,5000,1)',
  'margin is estimated only from second-hand units with a known purchase price'
);

select is(
  (
    select (qty, revenue_da) from public.shop_stats_categories('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
    where category_name = (select name_fr from public.categories where slug = 'telephones')
  )::text,
  '(2,13000)',
  'category breakdown sums quantity and revenue across both sale channels'
);

select is(
  (
    select repairs_count from public.shop_stats_requests('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
  )::int, 1,
  'request stats count today''s repair tickets (the fixture ticket)'
);

select is(
  (
    select (total_orders, confirmed_orders, conversion_rate)
    from public.shop_stats_conversion('00000000-0000-0000-0000-0000000a0001', current_date, current_date)
  )::text,
  '(1,1,100.0)',
  'conversion rate excludes only cancelled/returned orders'
);

select is(
  (
    select (sales_count, total_da, discount_da) from public.shop_cash_register_today('00000000-0000-0000-0000-0000000a0001')
  )::text,
  '(1,8000,0)',
  'today''s cash register total matches the counter sale just recorded'
);

insert into public.legal_pages (shop_id, page_type, content_fr, content_ar)
values ('00000000-0000-0000-0000-0000000a0001', 'privacy', 'Contenu FR', 'Contenu AR');

set local role anon;

select is(
  (select content_fr from public.public_get_legal_page('00000000-0000-0000-0000-0000000a0001', 'privacy')),
  'Contenu FR',
  'anyone can read a shop''s published legal page'
);

reset role;
select test_as('00000000-0000-0000-0000-00000000b001'::uuid); -- owner on shop B

select throws_ok(
  $$ select public.shop_stats_sales('00000000-0000-0000-0000-0000000a0001', current_date, current_date) $$,
  '42501',
  null,
  'shop B''s owner cannot read shop A''s stats'
);

reset role;

select * from finish();
rollback;
