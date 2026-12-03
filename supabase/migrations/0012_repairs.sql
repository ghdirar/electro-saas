-- Phase 11: repair requests, submitted publicly as a lightweight
-- "appointment request" (device, issue, desired date) and completed by
-- shop staff at physical drop-off (IMEI, screen-lock state, accessories
-- left, condition on arrival - none of that is asked of the public form).

alter table public.repair_tickets add column requested_date date;

-- Public submission RPC - same anti-spam shape as trade-ins (Algerian
-- phone format, cap on active requests per phone/shop), much lighter
-- payload (no photos, no desired product).
create or replace function public.public_create_repair_request(
  p_shop_id uuid,
  p_request_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_device_brand text,
  p_device_model text,
  p_issue_description text,
  p_requested_date date default null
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
  p_device_brand := nullif(trim(p_device_brand), '');
  p_device_model := nullif(trim(p_device_model), '');
  p_issue_description := nullif(trim(p_issue_description), '');

  if p_customer_name is null or p_customer_phone is null or p_device_brand is null
     or p_device_model is null or p_issue_description is null then
    raise exception 'name, phone, device brand/model and issue description are required' using errcode = '22023';
  end if;

  if p_customer_phone !~ '^0[5-7][0-9]{8}$' then
    raise exception 'phone must be a valid Algerian mobile number' using errcode = '22023';
  end if;

  select count(*) into v_open_requests
  from public.repair_tickets
  where shop_id = p_shop_id and customer_id in (
    select id from public.customers where shop_id = p_shop_id and phone = p_customer_phone
  ) and status not in ('remis', 'annule');

  if v_open_requests >= 3 then
    raise exception 'too many active repair requests for this phone number' using errcode = '42901';
  end if;

  insert into public.customers (shop_id, name, phone)
  values (p_shop_id, p_customer_name, p_customer_phone)
  on conflict (shop_id, phone) do update set name = excluded.name
  returning id into v_customer_id;

  v_token := gen_random_uuid();

  insert into public.repair_tickets (
    id, shop_id, customer_id, token, device_brand, device_model, issue_description, requested_date
  ) values (
    p_request_id, p_shop_id, v_customer_id, v_token, p_device_brand, p_device_model, p_issue_description, p_requested_date
  );

  return query select p_request_id, v_token;
end;
$$;

grant execute on function public.public_create_repair_request(
  uuid, uuid, text, text, text, text, text, date
) to anon, authenticated;

create or replace function public.public_get_repair_by_token(p_token uuid)
returns table (
  status public.repair_status, device_brand text, device_model text, issue_description text,
  requested_date date, quote_da integer, created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select r.status, r.device_brand, r.device_model, r.issue_description,
         r.requested_date, r.quote_da, r.created_at
  from public.repair_tickets r
  where r.token = p_token;
$$;

grant execute on function public.public_get_repair_by_token(uuid) to anon, authenticated;

create or replace function public.public_list_repair_status_history(p_token uuid)
returns table (status public.repair_status, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select h.status, h.created_at
  from public.repair_status_history h
  join public.repair_tickets r on r.id = h.repair_ticket_id
  where r.token = p_token
  order by h.created_at;
$$;

grant execute on function public.public_list_repair_status_history(uuid) to anon, authenticated;

-- Shop staff change repair_tickets.status directly (already covered by the
-- repair_tickets_write RLS policy, is_shop_member - technicien included);
-- this logs it automatically, same mechanism as orders (Phase 7).
create or replace function public.log_repair_status_history()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    insert into public.repair_status_history (repair_ticket_id, status) values (new.id, new.status);
  end if;
  return new;
end;
$$;

create trigger repair_tickets_log_status_history
  after update of status on public.repair_tickets
  for each row execute function public.log_repair_status_history();

-- Adding a part atomically decrements stock when it's sourced from the
-- shop's own inventory (variant_id not null) - same guarded UPDATE
-- anti-oversell as counter sales (Phase 9), not a separate check-then-write.
-- A part not linked to inventory (bought ad hoc from a supplier) just
-- records its cost, no stock movement.
create or replace function public.shop_add_repair_part(
  p_repair_ticket_id uuid,
  p_name text,
  p_quantity integer,
  p_unit_cost_da integer,
  p_variant_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_part_id uuid;
begin
  select shop_id into v_shop_id from public.repair_tickets where id = p_repair_ticket_id;

  if v_shop_id is null or not public.is_shop_member(v_shop_id) then
    raise exception 'not authorized for this repair ticket' using errcode = '42501';
  end if;

  if p_variant_id is not null then
    update public.product_variants
    set stock_quantity = stock_quantity - p_quantity
    where id = p_variant_id and stock_quantity >= p_quantity;

    if not found then
      raise exception 'insufficient stock for this part' using errcode = '55000';
    end if;
  end if;

  insert into public.repair_parts (repair_ticket_id, name, quantity, unit_cost_da, variant_id)
  values (p_repair_ticket_id, p_name, p_quantity, p_unit_cost_da, p_variant_id)
  returning id into v_part_id;

  return v_part_id;
end;
$$;

grant execute on function public.shop_add_repair_part(uuid, text, integer, integer, uuid) to authenticated;

-- Technician display: shop_members has no name, and auth.users isn't
-- exposed to PostgREST, so a small SECURITY DEFINER lookup is the minimal
-- fix for "assign a technician" needing something to show in a dropdown -
-- not a full profiles table, which nothing else in the app needs yet.
create or replace function public.shop_list_technicians(p_shop_id uuid)
returns table (user_id uuid, email text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_shop_member(p_shop_id) then
    raise exception 'not authorized for this shop' using errcode = '42501';
  end if;

  return query
  select m.user_id, u.email::text
  from public.shop_members m
  join auth.users u on u.id = m.user_id
  where m.shop_id = p_shop_id and m.role = 'technicien';
end;
$$;

grant execute on function public.shop_list_technicians(uuid) to authenticated;
