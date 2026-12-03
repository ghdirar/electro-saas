-- public_create_repair_request(): same anti-spam shape as trade-ins
-- (Algerian phone format, cap on open requests). Status changes by shop
-- staff are logged automatically (same trigger mechanism as orders).
-- shop_add_repair_part() atomically decrements stock when sourced from
-- inventory, same guarded UPDATE as counter sales.
begin;

select plan(10);

set local role anon;

select lives_ok(
  $$ select public.public_create_repair_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a120001',
       'Client Réparation', '0550222333', 'Samsung', 'Galaxy S21', 'Écran cassé', current_date + 2
     ) $$,
  'a repair request with a valid Algerian phone succeeds'
);

select throws_ok(
  $$ select public.public_create_repair_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a120002',
       'Client Réparation', '0033612345678', 'Samsung', 'Galaxy S21', 'Écran cassé', null
     ) $$,
  '22023',
  null,
  'a non-Algerian phone format is rejected'
);

reset role;

select is(
  (select status from public.repair_tickets where id = '00000000-0000-0000-0000-00000a120001')::text, 'recu',
  'a new request starts as "recu"'
);

set local role anon;

select public.public_create_repair_request(
  '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a120003',
  'Client Réparation', '0550222333', 'Apple', 'iPhone X', 'Batterie', null
);
select public.public_create_repair_request(
  '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a120004',
  'Client Réparation', '0550222333', 'Apple', 'iPhone 8', 'Batterie', null
);

select throws_ok(
  $$ select public.public_create_repair_request(
       '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000a120005',
       'Client Réparation', '0550222333', 'Apple', 'iPhone 7', 'Batterie', null
     ) $$,
  '42901',
  null,
  'a 4th open repair request for the same phone/shop is rejected'
);

reset role;

select token as the_token from public.repair_tickets where id = '00000000-0000-0000-0000-00000a120001' \gset

set local role anon;

select is(
  (select status from public.public_get_repair_by_token(:'the_token'::uuid))::text, 'recu',
  'the public tracking RPC returns the request status by token'
);

reset role;

select test_as('00000000-0000-0000-0000-00000000a002'::uuid); -- technicien on shop A

select lives_ok(
  $$ update public.repair_tickets set status = 'diagnostic' where id = '00000000-0000-0000-0000-00000a120001' $$,
  'a technicien (is_shop_member, not is_shop_staff) can update a repair ticket directly'
);

select is(
  (
    select count(*) from public.repair_status_history h
    where h.repair_ticket_id = '00000000-0000-0000-0000-00000a120001' and h.status = 'diagnostic'
  )::int, 1,
  'the status change was logged automatically'
);

reset role;

insert into public.product_variants (id, product_id, price_da, stock_quantity)
values ('00000000-0000-0000-0000-00000a0f0005', '00000000-0000-0000-0000-00000a0d0001', 1500, 2);

select test_as('00000000-0000-0000-0000-00000000a002'::uuid); -- technicien on shop A, again

select lives_ok(
  $$ select public.shop_add_repair_part(
       '00000000-0000-0000-0000-00000a120001', 'Vitre avant', 1, 1500, '00000000-0000-0000-0000-00000a0f0005'
     ) $$,
  'a technicien can add a repair part sourced from the shop''s own inventory'
);

reset role;

select is(
  (select stock_quantity from public.product_variants where id = '00000000-0000-0000-0000-00000a0f0005')::int, 1,
  'adding the part decremented stock by its quantity'
);

select test_as('00000000-0000-0000-0000-00000000a002'::uuid); -- technicien on shop A, again

select throws_ok(
  $$ select public.shop_add_repair_part(
       '00000000-0000-0000-0000-00000a120001', 'Vitre avant', 5, 1500, '00000000-0000-0000-0000-00000a0f0005'
     ) $$,
  '55000',
  null,
  'adding a part with insufficient stock is rejected'
);

reset role;

select * from finish();
rollback;
