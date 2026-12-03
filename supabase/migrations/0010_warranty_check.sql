-- Phase 9 (suite) : vérification publique de garantie, oubliée dans
-- 0009_counter_sales.sql. Le client saisit IMEI/numéro de série + téléphone
-- et voit uniquement la date de fin de garantie - jamais d'autre donnée
-- (nom du client, prix, etc.). Anti-spam : limite le nombre de tentatives
-- par (shop_id, téléphone) sur une fenêtre glissante.
create table public.warranty_check_attempts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  phone text not null,
  created_at timestamptz not null default now()
);

create index warranty_check_attempts_lookup_idx on public.warranty_check_attempts (shop_id, phone, created_at);

-- No RLS policies at all: nobody (not even shop staff) needs to read this
-- bookkeeping table directly, only the SECURITY DEFINER RPC below touches
-- it (table owner bypasses RLS).
alter table public.warranty_check_attempts enable row level security;

create or replace function public.public_check_warranty(p_shop_id uuid, p_imei_or_serial text, p_phone text)
returns table (found boolean, ends_at date, duration_months integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_imei text := nullif(trim(p_imei_or_serial), '');
  v_phone text := nullif(trim(p_phone), '');
  v_recent_attempts integer;
begin
  if v_imei is null or v_phone is null then
    raise exception 'imei/serial and phone are required' using errcode = '22023';
  end if;

  select count(*) into v_recent_attempts
  from public.warranty_check_attempts a
  where a.shop_id = p_shop_id and a.phone = v_phone and a.created_at > now() - interval '10 minutes';

  if v_recent_attempts >= 5 then
    raise exception 'too many attempts, try again later' using errcode = '42901';
  end if;

  insert into public.warranty_check_attempts (shop_id, phone) values (p_shop_id, v_phone);

  return query
  select true, w.ends_at, w.duration_months
  from public.warranties w
  join public.customers c on c.id = w.customer_id
  where w.shop_id = p_shop_id and w.imei_or_serial = v_imei and c.phone = v_phone
  order by w.ends_at desc
  limit 1;

  if not found then
    return query select false, null::date, null::integer;
  end if;
end;
$$;

grant execute on function public.public_check_warranty(uuid, text, text) to anon, authenticated;

-- Allow an optional manually-entered serial/IMEI on a new-item (variant)
-- counter-sale line too, not just on second-hand units (which already carry
-- their own IMEI) - otherwise a warranty on a new phone could never be
-- looked up by serial, only ones from second-hand stock.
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
  delete from tmp_counter_sale_items;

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
