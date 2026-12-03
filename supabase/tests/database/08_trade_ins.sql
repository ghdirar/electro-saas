-- public_create_trade_in_request(): anonymous submission with up to 5
-- photos, a basic Algerian mobile phone check, and a limit on how many
-- still-open requests the same phone can have per shop. Shop staff then
-- respond directly (status/estimate), already covered by is_shop_staff()
-- RLS from Phase 2 - no RPC needed for that side.
begin;

select plan(8);

set local role anon;

select lives_ok(
  $$ select public.public_create_trade_in_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110001',
       'Client Reprise', '0550111222', 'Apple', 'iPhone 11', 64, 'bon état', 85::smallint, 'chargeur',
       null, jsonb_build_array('00000000-0000-0000-0000-0000000a0001/00000000-0000-0000-0000-00000a110001/1.jpg')
     ) $$,
  'a trade-in request with a valid Algerian phone and one photo succeeds'
);

select throws_ok(
  $$ select public.public_create_trade_in_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110002',
       'Client Reprise', '0033612345678', 'Apple', 'iPhone 11', 64, 'bon état', 85::smallint, null, null, '[]'::jsonb
     ) $$,
  '22023',
  null,
  'a non-Algerian phone format is rejected'
);

select throws_ok(
  $$ select public.public_create_trade_in_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110003',
       'Client Reprise', '0550111333', 'Apple', 'iPhone 11', 64, 'bon état', 85::smallint, null, null,
       jsonb_build_array('p1.jpg', 'p2.jpg', 'p3.jpg', 'p4.jpg', 'p5.jpg', 'p6.jpg')
     ) $$,
  '22023',
  null,
  'more than 5 photos is rejected'
);

reset role;

select is(
  (select count(*) from public.trade_in_photos where trade_in_request_id = '00000000-0000-0000-0000-00000a110001')::int,
  1,
  'the submitted photo was recorded'
);

select is(
  (select status from public.trade_in_requests where id = '00000000-0000-0000-0000-00000a110001')::text, 'nouvelle',
  'a new request starts as "nouvelle"'
);

set local role anon;

-- The same phone already has 1 open request above; 2 more are allowed (cap
-- of 3), the 4th must be rejected.
select public.public_create_trade_in_request(
  '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110004',
  'Client Reprise', '0550111222', 'Samsung', 'Galaxy S20', 128, 'moyen', 70::smallint, null, null, '[]'::jsonb
);
select public.public_create_trade_in_request(
  '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110005',
  'Client Reprise', '0550111222', 'Samsung', 'Galaxy S21', 128, 'moyen', 70::smallint, null, null, '[]'::jsonb
);

select throws_ok(
  $$ select public.public_create_trade_in_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a110006',
       'Client Reprise', '0550111222', 'Samsung', 'Galaxy S22', 128, 'moyen', 70::smallint, null, null, '[]'::jsonb
     ) $$,
  '42901',
  null,
  'a 4th open trade-in request for the same phone/shop is rejected'
);

reset role;

-- anon has no direct select grant on trade_in_requests (public access only
-- goes through the RPCs) - look the token up as postgres first, then use
-- it from an anon-role call to the public tracking RPC.
select token as the_token from public.trade_in_requests where id = '00000000-0000-0000-0000-00000a110001' \gset

set local role anon;

select is(
  (select status from public.public_get_trade_in_by_token(:'the_token'::uuid))::text, 'nouvelle',
  'the public tracking RPC returns the request status by token'
);

reset role;

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ update public.trade_in_requests set status = 'estimee', estimate_da = 15000, estimate_valid_until = current_date + 7
     where id = '00000000-0000-0000-0000-00000a110001' $$,
  'shop staff can record an estimate directly'
);

reset role;

select * from finish();
rollback;
