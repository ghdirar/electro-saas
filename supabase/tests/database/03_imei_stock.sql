-- is_valid_imei() rejects malformed/invalid-checksum IMEIs, product_units
-- enforces it as a check constraint, and status changes are logged to
-- stock_movements automatically (entree on insert, vente on sale,
-- ajustement if a sold unit goes back to stock).
begin;

select plan(9);

select ok(public.is_valid_imei('490154203237518'), 'a known-valid IMEI (Luhn passes) is accepted');
select ok(not public.is_valid_imei('490154203237519'), 'the same number with a wrong check digit is rejected');
select ok(not public.is_valid_imei('12345'), 'a too-short string is rejected');
select ok(not public.is_valid_imei('49015420323751A'), 'a non-digit character is rejected');

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ insert into public.product_units (shop_id, product_id, imei, sale_price_da)
     values ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a0d0001',
             '490154203237518', 25000) $$,
  'a valid IMEI can be inserted'
);

select throws_ok(
  $$ insert into public.product_units (shop_id, product_id, imei, sale_price_da)
     values ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a0d0001',
             '490154203237519', 25000) $$,
  '23514',
  null,
  'an invalid-checksum IMEI is rejected by the check constraint'
);

select is(
  (select movement_type::text from public.stock_movements
   where product_unit_id = (select id from public.product_units where imei = '490154203237518')),
  'entree',
  'inserting a unit logs an "entree" stock movement'
);

select lives_ok(
  $$ update public.product_units set status = 'vendu' where imei = '490154203237518' $$,
  'the unit can be marked as sold'
);

select is(
  (
    select count(*) from public.stock_movements
    where product_unit_id = (select id from public.product_units where imei = '490154203237518')
      and movement_type = 'vente' and quantity_delta = -1
  )::int, 1,
  'selling a unit logs a "vente" stock movement with quantity_delta -1'
);

reset role;

select * from finish();
rollback;
