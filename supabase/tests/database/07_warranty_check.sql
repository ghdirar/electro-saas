-- public_check_warranty(): returns only the warranty end date (never the
-- customer's name, the product, or anything else) when IMEI/serial + phone
-- both match, rate-limited per (shop, phone). Also: a variant (new-item)
-- counter sale can now carry a manually entered serial, so its warranty is
-- checkable the same way as a second-hand unit's.
begin;

select plan(8);

insert into public.customers (id, shop_id, name, phone) values
  ('00000000-0000-0000-0000-00000a0c0099', '00000000-0000-0000-0000-0000000a0001', 'Client Garantie', '0550000055');

insert into public.warranties (shop_id, customer_id, imei_or_serial, duration_months)
values ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a0c0099', 'SN-ABC-100', 6);

set local role anon;

select is(
  (select found from public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'SN-ABC-100', '0550000055')),
  true,
  'a matching IMEI/serial + phone returns found = true'
);

select is(
  (select duration_months from public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'SN-ABC-100', '0550000055')),
  6,
  'the warranty duration is returned'
);

select is(
  (select found from public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'SN-ABC-100', '0550000099')),
  false,
  'the correct serial with the wrong phone returns found = false'
);

select is(
  (select found from public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'SN-WRONG', '0550000055')),
  false,
  'the correct phone with the wrong serial returns found = false'
);

select throws_ok(
  $$ select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', '', '0550000055') $$,
  '22023',
  null,
  'an empty serial is rejected'
);

-- Burn through the rate limit for a fresh phone number (5 attempts allowed
-- in the window), then the 6th must be rejected.
select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066');
select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066');
select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066');
select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066');
select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066');

select throws_ok(
  $$ select public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'whatever', '0550000066') $$,
  '42901',
  null,
  'a 6th attempt within the window is rejected (anti-spam rate limit)'
);

reset role;

insert into public.product_variants (id, product_id, price_da, stock_quantity)
values ('00000000-0000-0000-0000-00000a0f0004', '00000000-0000-0000-0000-00000a0d0001', 7000, 2);

update public.products set warranty_months = 12 where id = '00000000-0000-0000-0000-00000a0d0001';

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ select public.shop_create_counter_sale(
       '00000000-0000-0000-0000-0000000a0001', 'Client Neuf', '0550000077',
       0, jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-0000-0000-00000a0f0004', 'quantity', 1, 'serial', 'SN-NEUF-001'))
     ) $$,
  'a counter sale of a new item can carry a manually entered serial number'
);

reset role;
set local role anon;

select is(
  (select found from public.public_check_warranty('00000000-0000-0000-0000-0000000a0001', 'SN-NEUF-001', '0550000077')),
  true,
  'the manually entered serial on a new-item sale is checkable the same way'
);

reset role;

select * from finish();
rollback;
