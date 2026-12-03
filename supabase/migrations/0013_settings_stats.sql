-- Phase 12: settings, stats, cash register.
--
-- Most of the "Paramètres" scope (identity, contact, hours, delivery
-- zones, legal pages, staff invites) needs NO new RPC: shops, shop_opening_hours,
-- delivery_zones, legal_pages and shop_invitations already have owner/manager
-- RLS policies and a blanket table grant to `authenticated` (see 0003_rls.sql),
-- so the client can read/write them directly via supabase-js. This migration
-- only adds what's genuinely missing: a WhatsApp message-templates column,
-- and read-only stats/cash-register aggregation RPCs (kept server-side so we
-- don't haul every order/sale row to the client just to sum them).

-- ---------------------------------------------------------------------
-- WhatsApp message templates (per shop, free text with {{placeholders}}
-- the UI fills in client-side; falls back to a hardcoded default when null)
-- ---------------------------------------------------------------------

alter table public.shops add column whatsapp_templates jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------
-- Stats RPCs. All are SECURITY INVOKER (default) and check is_shop_staff()
-- explicitly up front, matching the direct-select pattern already used by
-- RLS on these tables - no need for SECURITY DEFINER since the caller is
-- meant to see only their own shop's data anyway.
-- ---------------------------------------------------------------------

create or replace function public.shop_stats_sales(p_shop_id uuid, p_from date, p_to date)
returns table (
  day date,
  orders_count bigint,
  orders_total_da bigint,
  counter_sales_count bigint,
  counter_sales_total_da bigint
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    d::date as day,
    coalesce(o.cnt, 0),
    coalesce(o.total, 0),
    coalesce(c.cnt, 0),
    coalesce(c.total, 0)
  from generate_series(p_from, p_to, interval '1 day') as d
  left join (
    select created_at::date as day, count(*) as cnt, sum(total_da) as total
    from public.orders
    where shop_id = p_shop_id and created_at::date between p_from and p_to
    group by 1
  ) o on o.day = d::date
  left join (
    select created_at::date as day, count(*) as cnt, sum(total_da) as total
    from public.counter_sales
    where shop_id = p_shop_id and created_at::date between p_from and p_to
    group by 1
  ) c on c.day = d::date
  order by day;
end;
$$;

grant execute on function public.shop_stats_sales(uuid, date, date) to authenticated;

create or replace function public.shop_stats_top_products(p_shop_id uuid, p_from date, p_to date, p_limit integer default 10)
returns table (
  product_id uuid,
  name text,
  view_count integer,
  sold_qty bigint,
  revenue_da bigint
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.name,
    p.view_count,
    coalesce(sold.qty, 0),
    coalesce(sold.revenue, 0)
  from public.products p
  left join (
    select lines.line_product_id, sum(lines.quantity) as qty, sum(lines.line_total_da) as revenue
    from (
      select oi.product_id as line_product_id, oi.quantity, oi.line_total_da
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where o.shop_id = p_shop_id and o.created_at::date between p_from and p_to
      union all
      select csi.product_id as line_product_id, csi.quantity, csi.line_total_da
      from public.counter_sale_items csi
      join public.counter_sales cs on cs.id = csi.counter_sale_id
      where cs.shop_id = p_shop_id and cs.created_at::date between p_from and p_to
    ) lines
    where lines.line_product_id is not null
    group by lines.line_product_id
  ) sold on sold.line_product_id = p.id
  where p.shop_id = p_shop_id
  order by coalesce(sold.qty, 0) desc, p.view_count desc
  limit p_limit;
end;
$$;

grant execute on function public.shop_stats_top_products(uuid, date, date, integer) to authenticated;

-- Estimated margin: sale price minus purchase price. Only computable for
-- second-hand units (product_units.purchase_price_da) - new-stock variants
-- have no purchase-cost column in the schema, so they're excluded here and
-- documented as a known limitation (DECISIONS.md).
create or replace function public.shop_stats_margin(p_shop_id uuid, p_from date, p_to date)
returns table (
  revenue_da bigint,
  cost_da bigint,
  margin_da bigint,
  units_counted bigint
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  with lines as (
    select oi.product_unit_id, oi.line_total_da
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.shop_id = p_shop_id and o.created_at::date between p_from and p_to
      and oi.product_unit_id is not null
    union all
    select csi.product_unit_id, csi.line_total_da
    from public.counter_sale_items csi
    join public.counter_sales cs on cs.id = csi.counter_sale_id
    where cs.shop_id = p_shop_id and cs.created_at::date between p_from and p_to
      and csi.product_unit_id is not null
  )
  select
    coalesce(sum(l.line_total_da), 0),
    coalesce(sum(pu.purchase_price_da), 0),
    coalesce(sum(l.line_total_da - coalesce(pu.purchase_price_da, 0)), 0),
    count(*)
  from lines l
  join public.product_units pu on pu.id = l.product_unit_id;
end;
$$;

grant execute on function public.shop_stats_margin(uuid, date, date) to authenticated;

create or replace function public.shop_stats_categories(p_shop_id uuid, p_from date, p_to date)
returns table (
  category_id uuid,
  category_name text,
  qty bigint,
  revenue_da bigint
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    c.id,
    c.name_fr,
    coalesce(sum(lines.quantity), 0),
    coalesce(sum(lines.line_total_da), 0)
  from public.categories c
  join public.products p on p.category_id = c.id and p.shop_id = p_shop_id
  left join (
    select oi.product_id, oi.quantity, oi.line_total_da
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.shop_id = p_shop_id and o.created_at::date between p_from and p_to
    union all
    select csi.product_id, csi.quantity, csi.line_total_da
    from public.counter_sale_items csi
    join public.counter_sales cs on cs.id = csi.counter_sale_id
    where cs.shop_id = p_shop_id and cs.created_at::date between p_from and p_to
  ) lines on lines.product_id = p.id
  group by c.id, c.name_fr
  having sum(lines.quantity) > 0
  order by revenue_da desc;
end;
$$;

grant execute on function public.shop_stats_categories(uuid, date, date) to authenticated;

create or replace function public.shop_stats_requests(p_shop_id uuid, p_from date, p_to date)
returns table (
  trade_ins_count bigint,
  trade_ins_by_status jsonb,
  repairs_count bigint,
  repairs_by_status jsonb
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    (select count(*) from public.trade_in_requests
      where shop_id = p_shop_id and created_at::date between p_from and p_to),
    (select coalesce(jsonb_object_agg(status, cnt), '{}'::jsonb)
      from (
        select status, count(*) as cnt from public.trade_in_requests
        where shop_id = p_shop_id and created_at::date between p_from and p_to
        group by status
      ) t),
    (select count(*) from public.repair_tickets
      where shop_id = p_shop_id and created_at::date between p_from and p_to),
    (select coalesce(jsonb_object_agg(status, cnt), '{}'::jsonb)
      from (
        select status, count(*) as cnt from public.repair_tickets
        where shop_id = p_shop_id and created_at::date between p_from and p_to
        group by status
      ) r);
end;
$$;

grant execute on function public.shop_stats_requests(uuid, date, date) to authenticated;

-- Conversion rate: share of orders that weren't cancelled/returned.
create or replace function public.shop_stats_conversion(p_shop_id uuid, p_from date, p_to date)
returns table (
  total_orders bigint,
  confirmed_orders bigint,
  conversion_rate numeric
)
language plpgsql
stable
as $$
declare
  v_total bigint;
  v_confirmed bigint;
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select count(*), count(*) filter (where status not in ('annulee', 'retournee'))
  into v_total, v_confirmed
  from public.orders
  where shop_id = p_shop_id and created_at::date between p_from and p_to;

  return query select
    v_total,
    v_confirmed,
    case when v_total = 0 then 0 else round(v_confirmed::numeric / v_total * 100, 1) end;
end;
$$;

grant execute on function public.shop_stats_conversion(uuid, date, date) to authenticated;

-- ---------------------------------------------------------------------
-- Cash register closing ("clôture de caisse du jour"). Scoped to counter
-- sales only - the schema's only explicit cash channel (payment_mode is
-- always 'especes'); online orders and repair deposits/balances have no
-- "paid in cash today" tracking in the schema, so they're out of scope
-- (documented in DECISIONS.md).
-- ---------------------------------------------------------------------

create or replace function public.shop_cash_register_today(p_shop_id uuid)
returns table (
  sales_count bigint,
  total_da bigint,
  discount_da bigint
)
language plpgsql
stable
as $$
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select count(*), coalesce(sum(cs.total_da), 0), coalesce(sum(cs.discount_da), 0)
  from public.counter_sales cs
  where cs.shop_id = p_shop_id and cs.created_at::date = current_date;
end;
$$;

grant execute on function public.shop_cash_register_today(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Public legal pages (privacy/terms/returns) - storefront display, same
-- SECURITY DEFINER + anon grant shape as the other public_* RPCs in
-- 0007_public_storefront.sql.
-- ---------------------------------------------------------------------

create or replace function public.public_get_legal_page(p_shop_id uuid, p_page_type public.legal_page_type)
returns table (content_fr text, content_ar text, updated_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select content_fr, content_ar, updated_at
  from public.legal_pages
  where shop_id = p_shop_id and page_type = p_page_type;
$$;

grant execute on function public.public_get_legal_page(uuid, public.legal_page_type) to anon, authenticated;
