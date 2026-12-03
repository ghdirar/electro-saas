-- Phase 10: trade-in requests, submitted by an anonymous visitor on the
-- storefront (brand/model/condition/photos/desired product), reviewed and
-- estimated by shop staff, tracked by the visitor via a token - same shape
-- as orders (Phase 7).

-- Storage: a private bucket for trade-in photos (image types only, size
-- capped, no public listing - per the brief). Photos are uploaded to
-- {shop_id}/{request_id}/{n}.<ext> *before* the request row exists (the
-- client generates the request id up front), so the upload check only
-- needs to confirm the shop itself is real and active, not that a specific
-- request row exists yet.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trade-in-photos', 'trade-in-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.is_active_shop(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.shops where id = p_shop_id and status = 'active');
$$;

grant execute on function public.is_active_shop(uuid) to anon, authenticated;

create policy trade_in_photos_upload on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'trade-in-photos'
    and public.is_active_shop((storage.foldername(name))[1]::uuid)
  );

create policy trade_in_photos_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'trade-in-photos'
    and public.is_shop_staff((storage.foldername(name))[1]::uuid)
  );

-- Public submission RPC. The request id is generated client-side (so
-- photos can be uploaded to their final path before this call), capped at
-- 5 photos, with a basic Algerian mobile phone format check and a limit on
-- how many still-open requests the same phone can have per shop.
create or replace function public.public_create_trade_in_request(
  p_shop_id uuid,
  p_request_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_brand text,
  p_model text,
  p_storage_gb integer default null,
  p_device_condition text default null,
  p_battery_health_pct smallint default null,
  p_accessories text default null,
  p_desired_product_id uuid default null,
  p_photo_paths jsonb default '[]'::jsonb
)
returns table (request_id uuid, token uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_token uuid;
  v_open_requests integer;
begin
  if not exists (select 1 from public.shops where id = p_shop_id and status = 'active') then
    raise exception 'unknown or inactive shop' using errcode = 'P0002';
  end if;

  p_customer_name := nullif(trim(p_customer_name), '');
  p_customer_phone := nullif(trim(p_customer_phone), '');
  p_brand := nullif(trim(p_brand), '');
  p_model := nullif(trim(p_model), '');

  if p_customer_name is null or p_customer_phone is null or p_brand is null or p_model is null then
    raise exception 'name, phone, brand and model are required' using errcode = '22023';
  end if;

  if p_customer_phone !~ '^0[5-7][0-9]{8}$' then
    raise exception 'phone must be a valid Algerian mobile number' using errcode = '22023';
  end if;

  if jsonb_array_length(coalesce(p_photo_paths, '[]'::jsonb)) > 5 then
    raise exception 'at most 5 photos are allowed' using errcode = '22023';
  end if;

  select count(*) into v_open_requests
  from public.trade_in_requests
  where shop_id = p_shop_id and customer_id in (
    select id from public.customers where shop_id = p_shop_id and phone = p_customer_phone
  ) and status not in ('refusee', 'finalisee');

  if v_open_requests >= 3 then
    raise exception 'too many active trade-in requests for this phone number' using errcode = '42901';
  end if;

  insert into public.customers (shop_id, name, phone)
  values (p_shop_id, p_customer_name, p_customer_phone)
  on conflict (shop_id, phone) do update set name = excluded.name
  returning id into v_customer_id;

  v_token := gen_random_uuid();

  insert into public.trade_in_requests (
    id, shop_id, customer_id, token, brand, model, storage_gb, device_condition,
    battery_health_pct, accessories, desired_product_id
  ) values (
    p_request_id, p_shop_id, v_customer_id, v_token, p_brand, p_model, p_storage_gb, p_device_condition,
    p_battery_health_pct, nullif(trim(p_accessories), ''), p_desired_product_id
  );

  insert into public.trade_in_photos (trade_in_request_id, url, sort_order)
  select p_request_id, t.path, t.ord - 1
  from jsonb_array_elements_text(coalesce(p_photo_paths, '[]'::jsonb)) with ordinality as t(path, ord);

  return query select p_request_id, v_token;
end;
$$;

grant execute on function public.public_create_trade_in_request(
  uuid, uuid, text, text, text, text, integer, text, smallint, text, uuid, jsonb
) to anon, authenticated;

create or replace function public.public_get_trade_in_by_token(p_token uuid)
returns table (
  status public.trade_in_status, brand text, model text, storage_gb integer,
  device_condition text, estimate_da integer, estimate_valid_until date, created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select t.status, t.brand, t.model, t.storage_gb, t.device_condition,
         t.estimate_da, t.estimate_valid_until, t.created_at
  from public.trade_in_requests t
  where t.token = p_token;
$$;

grant execute on function public.public_get_trade_in_by_token(uuid) to anon, authenticated;
