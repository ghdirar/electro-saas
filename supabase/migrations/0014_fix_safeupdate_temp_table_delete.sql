-- Critical fix found while building the Phase 13 concurrency load test:
-- `delete from tmp_order_items;` / `delete from tmp_counter_sale_items;`
-- (no WHERE clause - the temp table is always empty at that point anyway,
-- thanks to `on commit drop`, so this was defensive padding) crashes with
-- "DELETE requires a WHERE clause" (SQLSTATE 21000) whenever these RPCs are
-- called through the real PostgREST path. PostgREST connects as
-- `authenticator`, which Supabase's local/hosted stack preloads with the
-- `safeupdate` extension specifically to block unqualified UPDATE/DELETE
-- from the API - a safety net pgTAP never exercises, since pgTAP tests run
-- directly as `postgres` via psql, which isn't subject to it. This means
-- public_create_order() and shop_create_counter_sale() have been broken for
-- any real checkout/counter-sale since Phase 7/9, undetected because the
-- entire pgTAP suite (96 assertions, including dedicated oversell tests for
-- both functions) runs outside the one connection role that actually
-- enforces this. Fixed by using TRUNCATE instead of DELETE (not intercepted
-- by safeupdate, and faster for clearing a temp table besides).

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
  truncate tmp_order_items;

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

create or replace function public.shop_create_counter_sale(
  p_shop_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_discount_da integer,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_sale_id uuid;
  v_subtotal integer := 0;
  v_discount integer := coalesce(p_discount_da, 0);
  v_item jsonb;
  v_variant_id uuid;
  v_unit_id uuid;
  v_quantity integer;
  v_product_id uuid;
  v_product_name text;
  v_unit_price integer;
  v_warranty_months integer;
  v_imei text;
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized for this shop' using errcode = '42501';
  end if;

  p_customer_name := nullif(trim(p_customer_name), '');
  p_customer_phone := nullif(trim(p_customer_phone), '');

  if jsonb_array_length(p_items) = 0 then
    raise exception 'a sale needs at least one item' using errcode = '22023';
  end if;

  if p_customer_name is not null and p_customer_phone is not null then
    insert into public.customers (shop_id, name, phone)
    values (p_shop_id, p_customer_name, p_customer_phone)
    on conflict (shop_id, phone) do update set name = excluded.name
    returning id into v_customer_id;
  end if;

  v_sale_id := gen_random_uuid();

  create temporary table if not exists tmp_counter_sale_items (
    product_id uuid, variant_id uuid, product_unit_id uuid,
    name_snapshot text, unit_price_da integer, quantity integer, line_total_da integer,
    warranty_months integer, imei_or_serial text
  ) on commit drop;
  truncate tmp_counter_sale_items;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_variant_id := nullif(v_item ->> 'variant_id', '')::uuid;
    v_unit_id := nullif(v_item ->> 'product_unit_id', '')::uuid;
    v_quantity := coalesce((v_item ->> 'quantity')::integer, 1);
    v_imei := null;

    if v_variant_id is not null then
      update public.product_variants v
      set stock_quantity = stock_quantity - v_quantity
      from public.products p
      where v.id = v_variant_id and v.product_id = p.id and p.shop_id = p_shop_id
        and v.is_available and v.stock_quantity >= v_quantity
      returning v.product_id, p.name, v.price_da, p.warranty_months
        into v_product_id, v_product_name, v_unit_price, v_warranty_months;

      if not found then
        raise exception 'insufficient stock for one of the selected items' using errcode = '55000';
      end if;

      v_imei := nullif(trim(v_item ->> 'serial'), '');
    elsif v_unit_id is not null then
      v_quantity := 1;
      update public.product_units u
      set status = 'vendu'
      from public.products p
      where u.id = v_unit_id and u.product_id = p.id and p.shop_id = p_shop_id and u.status = 'en_stock'
      returning u.product_id, p.name, u.sale_price_da, p.warranty_months, u.imei
        into v_product_id, v_product_name, v_unit_price, v_warranty_months, v_imei;

      if not found then
        raise exception 'one of the selected items is no longer available' using errcode = '55000';
      end if;
    else
      raise exception 'each item needs a variant_id or a product_unit_id' using errcode = '22023';
    end if;

    insert into tmp_counter_sale_items (
      product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da,
      warranty_months, imei_or_serial
    )
    values (
      v_product_id, v_variant_id, v_unit_id, v_product_name, v_unit_price, v_quantity, v_unit_price * v_quantity,
      v_warranty_months, v_imei
    );

    v_subtotal := v_subtotal + v_unit_price * v_quantity;
  end loop;

  if v_discount > v_subtotal then
    raise exception 'discount cannot exceed the subtotal' using errcode = '22023';
  end if;

  insert into public.counter_sales (id, shop_id, customer_id, subtotal_da, discount_da, total_da, created_by)
  values (v_sale_id, p_shop_id, v_customer_id, v_subtotal, v_discount, v_subtotal - v_discount, auth.uid());

  insert into public.counter_sale_items (counter_sale_id, product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da)
  select v_sale_id, product_id, variant_id, product_unit_id, name_snapshot, unit_price_da, quantity, line_total_da
  from tmp_counter_sale_items;

  if v_customer_id is not null then
    insert into public.warranties (shop_id, customer_id, product_unit_id, imei_or_serial, duration_months)
    select p_shop_id, v_customer_id, product_unit_id, imei_or_serial, warranty_months
    from tmp_counter_sale_items
    where warranty_months > 0;
  end if;

  return v_sale_id;
end;
$$;
