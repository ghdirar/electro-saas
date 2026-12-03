-- Row Level Security for every table, plus the auth helper functions
-- policies are built on.
--
-- Design (see DECISIONS.md):
-- * A technician (`role = 'technicien'`) only ever gets access through
--   `is_shop_member()` (repairs tables). Every other business-data table
--   uses `is_shop_staff()`, which explicitly excludes technicians.
-- * The super admin bypass (`is_super_admin()`) is granted ONLY on
--   platform-management tables (shops, shop_members, subscriptions,
--   admin_audit_log, categories/brands/spec_templates). It is deliberately
--   NOT granted on any customer-facing business-data table (products,
--   orders, customers, repairs, trade-ins, warranties, sales, stock) —
--   per the brief, the super admin manages shops/subscriptions without
--   access to shops' detailed customer data.
-- * Nothing here grants anything to `anon` — the public never touches
--   tables directly, only SECURITY DEFINER RPCs added in later phases.

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.super_admins sa where sa.user_id = auth.uid());
$$;

grant execute on function public.is_super_admin() to authenticated;

create or replace function public.shop_role(p_shop_id uuid)
returns public.shop_member_role
language sql
stable
security definer
set search_path = public
as $$
  select m.role
  from public.shop_members m
  where m.shop_id = p_shop_id and m.user_id = auth.uid()
  limit 1;
$$;

grant execute on function public.shop_role(uuid) to authenticated;

create or replace function public.is_shop_member(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop_id and m.user_id = auth.uid()
  );
$$;

grant execute on function public.is_shop_member(uuid) to authenticated;

-- Every role except "technicien" — used to gate all business-data tables
-- that are not repair-related.
create or replace function public.is_shop_staff(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop_id
      and m.user_id = auth.uid()
      and m.role <> 'technicien'
  );
$$;

grant execute on function public.is_shop_staff(uuid) to authenticated;

create or replace function public.my_shop_memberships()
returns table (shop_id uuid, shop_slug text, shop_name text, role public.shop_member_role)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.slug, s.name, m.role
  from public.shop_members m
  join public.shops s on s.id = m.shop_id
  where m.user_id = auth.uid();
$$;

grant execute on function public.my_shop_memberships() to authenticated;

-- ---------------------------------------------------------------------
-- Enable RLS everywhere.
-- ---------------------------------------------------------------------

alter table public.shops enable row level security;
alter table public.shop_opening_hours enable row level security;
alter table public.shop_members enable row level security;
alter table public.super_admins enable row level security;
alter table public.subscriptions enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.categories enable row level security;
alter table public.shop_categories enable row level security;
alter table public.brands enable row level security;
alter table public.spec_templates enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_units enable row level security;
alter table public.customers enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.trade_in_requests enable row level security;
alter table public.trade_in_photos enable row level security;
alter table public.repair_tickets enable row level security;
alter table public.repair_status_history enable row level security;
alter table public.repair_parts enable row level security;
alter table public.warranties enable row level security;
alter table public.stock_movements enable row level security;
alter table public.counter_sales enable row level security;
alter table public.counter_sale_items enable row level security;
alter table public.legal_pages enable row level security;

-- ---------------------------------------------------------------------
-- Platform-management tables (super admin bypass allowed).
-- ---------------------------------------------------------------------

create policy shops_select on public.shops
  for select using (public.is_shop_member(id) or public.is_super_admin());

create policy shops_update on public.shops
  for update using (public.shop_role(id) = 'owner' or public.is_super_admin());

create policy shops_insert_super_admin on public.shops
  for insert with check (public.is_super_admin());

create policy shops_delete_super_admin on public.shops
  for delete using (public.is_super_admin());

create policy shop_opening_hours_select on public.shop_opening_hours
  for select using (public.is_shop_member(shop_id) or public.is_super_admin());

create policy shop_opening_hours_write on public.shop_opening_hours
  for all using (
    public.shop_role(shop_id) in ('owner', 'manager') or public.is_super_admin()
  )
  with check (
    public.shop_role(shop_id) in ('owner', 'manager') or public.is_super_admin()
  );

create policy shop_members_select on public.shop_members
  for select using (public.is_shop_member(shop_id) or public.is_super_admin());

create policy shop_members_write on public.shop_members
  for all using (public.shop_role(shop_id) = 'owner' or public.is_super_admin())
  with check (public.shop_role(shop_id) = 'owner' or public.is_super_admin());

create policy subscriptions_super_admin on public.subscriptions
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy admin_audit_log_super_admin on public.admin_audit_log
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------
-- Global catalog taxonomy: readable by any signed-in shop staff member,
-- writable only by the super admin (shared across every shop).
-- ---------------------------------------------------------------------

create policy categories_select on public.categories
  for select to authenticated using (true);

create policy categories_write on public.categories
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy brands_select on public.brands
  for select to authenticated using (true);

create policy brands_write on public.brands
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy spec_templates_select on public.spec_templates
  for select to authenticated using (true);

create policy spec_templates_write on public.spec_templates
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy shop_categories_select on public.shop_categories
  for select using (public.is_shop_member(shop_id));

create policy shop_categories_write on public.shop_categories
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- ---------------------------------------------------------------------
-- Business-data tables: shop staff only (technicians excluded), no
-- super-admin bypass.
-- ---------------------------------------------------------------------

create policy products_select on public.products
  for select using (public.is_shop_staff(shop_id));

create policy products_write on public.products
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy product_images_select on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  );

create policy product_images_write on public.product_images
  for all using (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  )
  with check (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  );

create policy product_variants_select on public.product_variants
  for select using (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  );

create policy product_variants_write on public.product_variants
  for all using (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  )
  with check (
    exists (select 1 from public.products p where p.id = product_id and public.is_shop_staff(p.shop_id))
  );

create policy product_units_select on public.product_units
  for select using (public.is_shop_staff(shop_id));

create policy product_units_write on public.product_units
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy customers_select on public.customers
  for select using (public.is_shop_staff(shop_id));

create policy customers_write on public.customers
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy delivery_zones_select on public.delivery_zones
  for select using (public.is_shop_staff(shop_id));

create policy delivery_zones_write on public.delivery_zones
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy orders_select on public.orders
  for select using (public.is_shop_staff(shop_id));

create policy orders_write on public.orders
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy order_items_select on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  );

create policy order_items_write on public.order_items
  for all using (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  )
  with check (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  );

create policy order_status_history_select on public.order_status_history
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  );

create policy order_status_history_write on public.order_status_history
  for all using (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  )
  with check (
    exists (select 1 from public.orders o where o.id = order_id and public.is_shop_staff(o.shop_id))
  );

create policy trade_in_requests_select on public.trade_in_requests
  for select using (public.is_shop_staff(shop_id));

create policy trade_in_requests_write on public.trade_in_requests
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy trade_in_photos_select on public.trade_in_photos
  for select using (
    exists (
      select 1 from public.trade_in_requests t
      where t.id = trade_in_request_id and public.is_shop_staff(t.shop_id)
    )
  );

create policy trade_in_photos_write on public.trade_in_photos
  for all using (
    exists (
      select 1 from public.trade_in_requests t
      where t.id = trade_in_request_id and public.is_shop_staff(t.shop_id)
    )
  )
  with check (
    exists (
      select 1 from public.trade_in_requests t
      where t.id = trade_in_request_id and public.is_shop_staff(t.shop_id)
    )
  );

create policy warranties_select on public.warranties
  for select using (public.is_shop_staff(shop_id));

create policy warranties_write on public.warranties
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy stock_movements_select on public.stock_movements
  for select using (public.is_shop_staff(shop_id));

create policy stock_movements_write on public.stock_movements
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy counter_sales_select on public.counter_sales
  for select using (public.is_shop_staff(shop_id));

create policy counter_sales_write on public.counter_sales
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy counter_sale_items_select on public.counter_sale_items
  for select using (
    exists (
      select 1 from public.counter_sales c
      where c.id = counter_sale_id and public.is_shop_staff(c.shop_id)
    )
  );

create policy counter_sale_items_write on public.counter_sale_items
  for all using (
    exists (
      select 1 from public.counter_sales c
      where c.id = counter_sale_id and public.is_shop_staff(c.shop_id)
    )
  )
  with check (
    exists (
      select 1 from public.counter_sales c
      where c.id = counter_sale_id and public.is_shop_staff(c.shop_id)
    )
  );

create policy legal_pages_select on public.legal_pages
  for select using (public.is_shop_staff(shop_id));

create policy legal_pages_write on public.legal_pages
  for all using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- ---------------------------------------------------------------------
-- Repairs: every shop role (including "technicien") can access — the
-- technician's restriction is that repairs are the ONLY tables they can
-- reach, which falls out naturally from every other policy above using
-- is_shop_staff() instead of is_shop_member().
-- ---------------------------------------------------------------------

create policy repair_tickets_select on public.repair_tickets
  for select using (public.is_shop_member(shop_id));

create policy repair_tickets_write on public.repair_tickets
  for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

create policy repair_status_history_select on public.repair_status_history
  for select using (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  );

create policy repair_status_history_write on public.repair_status_history
  for all using (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  )
  with check (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  );

create policy repair_parts_select on public.repair_parts
  for select using (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  );

create policy repair_parts_write on public.repair_parts
  for all using (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  )
  with check (
    exists (
      select 1 from public.repair_tickets r
      where r.id = repair_ticket_id and public.is_shop_member(r.shop_id)
    )
  );

-- ---------------------------------------------------------------------
-- Table-level GRANTs — RLS restricts rows, but Postgres also requires the
-- base SQL privilege before RLS is even evaluated (see salon-saas
-- migration 0012 for the production incident this avoids pre-emptively).
-- ---------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
