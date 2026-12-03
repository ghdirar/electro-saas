-- Phase 7: letting a visitor add a specific second-hand unit to the cart
-- needs its id (safe to expose - it's just a row id, never the IMEI).
create or replace function public.public_list_available_product_units(p_product_id uuid)
returns table (id uuid, grade public.product_grade, battery_health_pct smallint, sale_price_da integer)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.grade, u.battery_health_pct, u.sale_price_da
  from public.product_units u
  where u.product_id = p_product_id and u.status = 'en_stock'
  order by u.sale_price_da;
$$;

grant execute on function public.public_list_available_product_units(uuid) to anon, authenticated;

-- Phase 7: delivery zones need to be public too, since the checkout form
-- has to show wilaya + fee before the order RPC is ever called.
create or replace function public.public_list_delivery_zones(p_shop_id uuid)
returns table (wilaya_code text, wilaya_name_fr text, wilaya_name_ar text, price_da integer, free_above_da integer)
language sql
stable
security definer
set search_path = public
as $$
  select z.wilaya_code, z.wilaya_name_fr, z.wilaya_name_ar, z.price_da, z.free_above_da
  from public.delivery_zones z
  where z.shop_id = p_shop_id
  order by z.wilaya_name_fr;
$$;

grant execute on function public.public_list_delivery_zones(uuid) to anon, authenticated;

-- Phase 7: cart checkout as a single atomic, SECURITY DEFINER RPC. Stock is
-- decremented (variants) or reserved (second-hand units) with a guarded
-- UPDATE ("where stock_quantity >= qty" / "where status = 'en_stock'") so a
-- row that doesn't satisfy it updates zero rows instead of going negative —
-- that's what prevents oversell under concurrent checkouts, not an
-- application-level check-then-write (which would race). Idempotency is
-- checked first, before any stock mutation, so a client retry of the same
-- idempotency_key never decrements stock twice.

create or replace function public.public_create_order(
  p_shop_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_mode public.order_mode,
  p_wilaya_code text,
  p_delivery_address text,
  p_note text,
  p_items jsonb,
  p_idempotency_key text
)
returns table (order_id uuid, order_token uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
  v_order_token uuid;
  v_subtotal integer := 0;
  v_delivery_fee integer := 0;
  v_item jsonb;
  v_variant_id uuid;
  v_unit_id uuid;
  v_quantity integer;
  v_product_id uuid;
  v_product_name text;
  v_unit_price integer;
  v_zone record;
begin
  p_wilaya_code := nullif(trim(p_wilaya_code), '');
  p_delivery_address := nullif(trim(p_delivery_address), '');
  p_note := nullif(trim(p_note), '');

  if not exists (select 1 from public.shops where id = p_shop_id and status = 'active') then
    raise exception 'unknown or inactive shop' using errcode = 'P0002';
  end if;

  -- Idempotent retry: return the existing order untouched, before any stock
  -- mutation happens.
  select o.id, o.token into v_order_id, v_order_token
  from public.orders o
  where o.shop_id = p_shop_id and o.idempotency_key = p_idempotency_key;

  if found then
    return query select v_order_id, v_order_token;
    return;
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'an order needs at least one item' using errcode = '22023';
  end if;

  insert into public.customers (shop_id, name, phone)
  values (p_shop_id, p_customer_name, p_customer_phone)
  on conflict (shop_id, phone) do update set name = excluded.name
  returning id into v_customer_id;

  v_order_id := gen_random_uuid();
  v_order_token := gen_random_uuid();

  create temporary table if not exists tmp_order_items (
    product_id uuid, variant_id uuid, product_unit_id uuid,
    name_snapshot text, unit_price_da integer, quantity integer, line_total_da integer
  ) on commit drop;
  delete from tmp_order_items;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_variant_id := nullif(v_item ->> 'variant_id', '')::uuid;
    v_unit_id := nullif(v_item ->> 'product_unit_id', '')::uuid;
    v_quantity := coalesce((v_item ->> 'quantity')::integer, 1);

    if v_variant_id is not null then
      update public.product_variants v
      set stock_quantity = stock_quantity - v_quantity
      from public.products p
      where v.id = v_variant_id and v.product_id = p.id and p.is_published
        and v.is_available and v.stock_quantity >= v_quantity
      returning v.product_id, p.name, v.price_da into v_product_id, v_product_name, v_unit_price;

      if not found then
        raise exception 'insufficient stock for one of the selected items' using errcode = '55000';
      end if;
    elsif v_unit_id is not null then
      v_quantity := 1;
      update public.product_units u
      set status = 'reserve'
      from public.products p
      where u.id = v_unit_id and u.product_id = p.id and p.is_published and u.status = 'en_stock'
      returning u.product_id, p.name, u.sale_price_da into v_product_id, v_product_name, v_unit_price;

      if not found then
        raise exception 'one of the selected items is no longer available' using errcode = '55000';
      end if;
    else
      raise exception 'each item needs a variant_id or a product_unit_id' using errcode = '22023';
    end if;

    insert into tmp_order_items (product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da)
    values (v_product_id, v_variant_id, v_unit_id, v_product_name, v_unit_price, v_quantity, v_unit_price * v_quantity);

    v_subtotal := v_subtotal + v_unit_price * v_quantity;
  end loop;

  if p_mode = 'livraison' then
    select * into v_zone from public.delivery_zones
    where shop_id = p_shop_id and wilaya_code = p_wilaya_code;

    if not found then
      raise exception 'delivery is not available for this wilaya' using errcode = '22023';
    end if;

    v_delivery_fee := v_zone.price_da;
    if v_zone.free_above_da is not null and v_subtotal >= v_zone.free_above_da then
      v_delivery_fee := 0;
    end if;
  end if;

  insert into public.orders (
    id, shop_id, customer_id, token, mode, wilaya_code, delivery_address, note,
    subtotal_da, delivery_fee_da, total_da, idempotency_key
  ) values (
    v_order_id, p_shop_id, v_customer_id, v_order_token, p_mode,
    case when p_mode = 'livraison' then p_wilaya_code else null end,
    case when p_mode = 'livraison' then p_delivery_address else null end,
    p_note, v_subtotal, v_delivery_fee, v_subtotal + v_delivery_fee, p_idempotency_key
  );

  insert into public.order_items (order_id, product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da)
  select v_order_id, product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da
  from tmp_order_items;

  insert into public.order_status_history (order_id, status) values (v_order_id, 'recue');

  return query select v_order_id, v_order_token;
end;
$$;

grant execute on function public.public_create_order(
  uuid, text, text, public.order_mode, text, text, text, jsonb, text
) to anon, authenticated;

create or replace function public.public_get_order(p_token uuid)
returns table (
  status public.order_status, mode public.order_mode, wilaya_code text,
  subtotal_da integer, delivery_fee_da integer, total_da integer,
  created_at timestamptz, rejection_reason text, carrier_tracking_number text
)
language sql
stable
security definer
set search_path = public
as $$
  select o.status, o.mode, o.wilaya_code, o.subtotal_da, o.delivery_fee_da,
         o.total_da, o.created_at, o.rejection_reason, o.carrier_tracking_number
  from public.orders o
  where o.token = p_token;
$$;

grant execute on function public.public_get_order(uuid) to anon, authenticated;

create or replace function public.public_list_order_items(p_token uuid)
returns table (name_snapshot text, unit_price_da integer, quantity integer, line_total_da integer)
language sql
stable
security definer
set search_path = public
as $$
  select oi.name_snapshot, oi.unit_price_da, oi.quantity, oi.line_total_da
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where o.token = p_token;
$$;

grant execute on function public.public_list_order_items(uuid) to anon, authenticated;

create or replace function public.public_list_order_status_history(p_token uuid)
returns table (status public.order_status, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select h.status, h.created_at
  from public.order_status_history h
  join public.orders o on o.id = h.order_id
  where o.token = p_token
  order by h.created_at;
$$;

grant execute on function public.public_list_order_status_history(uuid) to anon, authenticated;

-- Shop staff change orders.status directly (already covered by the
-- orders_write RLS policy); this logs it to order_status_history so that
-- never has to be orchestrated by the admin UI either.
create or replace function public.log_order_status_history()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status) values (new.id, new.status);
  end if;
  return new;
end;
$$;

create trigger orders_log_status_history
  after update of status on public.orders
  for each row execute function public.log_order_status_history();
