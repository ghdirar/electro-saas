-- Core multi-tenant schema for the electronics-shop SaaS.
--
-- Design notes (see DECISIONS.md):
-- * `categories` and `brands` are GLOBAL reference tables (electronics
--   categories/brands are the same across shops); each shop activates the
--   categories it sells via `shop_categories`.
-- * New-stock items are tracked by `product_variants` (quantity-based:
--   storage/RAM/color combos). Second-hand items are tracked individually
--   in `product_units` (one row per physical device, with IMEI/serial),
--   since each has its own condition, battery health and price.
-- * Amounts are integers (DA). Dates are UTC; display in Africa/Algiers is
--   an application-layer concern.
-- * Repair tickets deliberately have NO column for a device's lock
--   code/password — it must never be stored, in clear or otherwise.

create type public.shop_type as enum ('telephones', 'informatique', 'mixte', 'accessoires_reparation');
create type public.shop_status as enum ('active', 'suspended');
create type public.shop_member_role as enum ('owner', 'manager', 'vendeur', 'technicien');
create type public.product_condition as enum ('neuf', 'occasion', 'reconditionne');
create type public.product_grade as enum ('A', 'B', 'C');
create type public.unit_status as enum ('en_stock', 'reserve', 'vendu');
create type public.order_status as enum ('recue', 'confirmee', 'expediee', 'livree', 'retournee', 'annulee');
create type public.order_mode as enum ('livraison', 'retrait');
create type public.trade_in_status as enum ('nouvelle', 'estimee', 'acceptee', 'refusee', 'finalisee');
create type public.repair_status as enum (
  'recu', 'diagnostic', 'devis_envoye', 'accepte', 'en_reparation', 'pret', 'remis', 'annule'
);
create type public.stock_movement_type as enum ('entree', 'vente', 'ajustement');
create type public.legal_page_type as enum ('privacy', 'terms', 'returns_warranty');

-- ---------------------------------------------------------------------
-- Shops & membership
-- ---------------------------------------------------------------------

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  shop_type public.shop_type not null default 'mixte',
  status public.shop_status not null default 'active',
  logo_url text,
  banner_url text,
  primary_color text not null default '#2563eb',
  address text,
  map_link text,
  phone text,
  whatsapp_phone text,
  instagram_url text,
  facebook_url text,
  timezone text not null default 'Africa/Algiers',
  default_locale text not null default 'fr' check (default_locale in ('fr', 'ar')),
  min_free_delivery_da integer,
  subscription_paid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_opening_hours (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  is_closed boolean not null default false,
  open_time time,
  close_time time,
  unique (shop_id, weekday)
);

create table public.shop_members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.shop_member_role not null,
  created_at timestamptz not null default now(),
  unique (shop_id, user_id)
);

create index shop_members_user_idx on public.shop_members (user_id);

create table public.super_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  paid_until date not null,
  amount_da integer,
  recorded_by uuid references auth.users (id),
  note text,
  created_at timestamptz not null default now()
);

create index subscriptions_shop_idx on public.subscriptions (shop_id, created_at desc);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id),
  action text not null,
  target_shop_id uuid references public.shops (id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Catalog: global taxonomy, per-shop products
-- ---------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fr text not null,
  name_ar text not null,
  sort_order integer not null default 0
);

create table public.shop_categories (
  shop_id uuid not null references public.shops (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  active boolean not null default true,
  primary key (shop_id, category_id)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  logo_url text
);

create table public.spec_templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  -- JSON Schema-ish description of the technical-specs fields shown for
  -- products in this category (field key, label_fr/label_ar, type, unit).
  fields jsonb not null default '[]'::jsonb,
  unique (category_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  brand_id uuid references public.brands (id) on delete set null,
  slug text not null,
  name text not null,
  description_fr text,
  description_ar text,
  condition public.product_condition not null default 'neuf',
  base_price_da integer not null check (base_price_da >= 0),
  compare_at_price_da integer check (compare_at_price_da is null or compare_at_price_da > base_price_da),
  warranty_months integer not null default 0 check (warranty_months >= 0),
  specs jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, slug)
);

create index products_shop_idx on public.products (shop_id);
create index products_category_idx on public.products (category_id);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  alt_text text,
  sort_order integer not null default 0
);

create index product_images_product_idx on public.product_images (product_id, sort_order);

-- Quantity-based stock for new/reconditioned items: one row per
-- storage/RAM/color combination.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text,
  storage_gb integer,
  ram_gb integer,
  color text,
  price_da integer not null check (price_da >= 0),
  compare_at_price_da integer check (compare_at_price_da is null or compare_at_price_da > price_da),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 2,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create index product_variants_product_idx on public.product_variants (product_id);

-- Second-hand items tracked individually (each has its own IMEI/serial,
-- condition grade and battery health). The IMEI is never exposed by any
-- public-facing RPC.
create table public.product_units (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  imei text not null,
  grade public.product_grade,
  battery_health_pct smallint check (battery_health_pct between 0 and 100),
  accessories_included text,
  purchase_price_da integer,
  source_seller text,
  source_date date,
  sale_price_da integer not null check (sale_price_da >= 0),
  status public.unit_status not null default 'en_stock',
  created_at timestamptz not null default now(),
  unique (shop_id, imei)
);

create index product_units_product_idx on public.product_units (product_id);
create index product_units_status_idx on public.product_units (shop_id, status);

-- ---------------------------------------------------------------------
-- Customers, delivery zones
-- ---------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  phone text not null,
  wilaya_code text,
  address text,
  created_at timestamptz not null default now(),
  unique (shop_id, phone)
);

create index customers_shop_idx on public.customers (shop_id);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  wilaya_code text not null,
  wilaya_name_fr text not null,
  wilaya_name_ar text not null,
  price_da integer not null check (price_da >= 0),
  free_above_da integer,
  unique (shop_id, wilaya_code)
);

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  token uuid not null default gen_random_uuid() unique,
  status public.order_status not null default 'recue',
  mode public.order_mode not null,
  wilaya_code text,
  delivery_address text,
  note text,
  subtotal_da integer not null check (subtotal_da >= 0),
  delivery_fee_da integer not null default 0 check (delivery_fee_da >= 0),
  total_da integer not null check (total_da >= 0),
  rejection_reason text,
  carrier_tracking_number text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, idempotency_key)
);

create index orders_shop_idx on public.orders (shop_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  variant_id uuid references public.product_variants (id) on delete restrict,
  product_unit_id uuid references public.product_units (id) on delete restrict,
  name_snapshot text not null,
  unit_price_da integer not null check (unit_price_da >= 0),
  quantity integer not null default 1 check (quantity > 0),
  line_total_da integer not null check (line_total_da >= 0)
);

create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Trade-ins (reprise)
-- ---------------------------------------------------------------------

create table public.trade_in_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  token uuid not null default gen_random_uuid() unique,
  brand text not null,
  model text not null,
  storage_gb integer,
  device_condition text,
  battery_health_pct smallint check (battery_health_pct between 0 and 100),
  accessories text,
  desired_product_id uuid references public.products (id) on delete set null,
  status public.trade_in_status not null default 'nouvelle',
  estimate_da integer,
  estimate_valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trade_in_requests_shop_idx on public.trade_in_requests (shop_id, created_at desc);

create table public.trade_in_photos (
  id uuid primary key default gen_random_uuid(),
  trade_in_request_id uuid not null references public.trade_in_requests (id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);

-- ---------------------------------------------------------------------
-- Repairs
-- ---------------------------------------------------------------------

create table public.repair_tickets (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  token uuid not null default gen_random_uuid() unique,
  device_brand text not null,
  device_model text not null,
  imei text,
  issue_description text not null,
  accessories_left text,
  condition_on_arrival text,
  -- Whether the device was left screen-locked — never the code/password itself.
  device_locked boolean not null default false,
  diagnostic text,
  quote_da integer,
  deposit_da integer,
  assigned_technician_id uuid references auth.users (id) on delete set null,
  status public.repair_status not null default 'recu',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index repair_tickets_shop_idx on public.repair_tickets (shop_id, created_at desc);
create index repair_tickets_technician_idx on public.repair_tickets (assigned_technician_id);

create table public.repair_status_history (
  id uuid primary key default gen_random_uuid(),
  repair_ticket_id uuid not null references public.repair_tickets (id) on delete cascade,
  status public.repair_status not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.repair_parts (
  id uuid primary key default gen_random_uuid(),
  repair_ticket_id uuid not null references public.repair_tickets (id) on delete cascade,
  name text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_cost_da integer not null default 0 check (unit_cost_da >= 0),
  variant_id uuid references public.product_variants (id) on delete set null
);

-- ---------------------------------------------------------------------
-- Warranties
-- ---------------------------------------------------------------------

create table public.warranties (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  order_item_id uuid references public.order_items (id) on delete set null,
  product_unit_id uuid references public.product_units (id) on delete set null,
  imei_or_serial text,
  starts_at date not null default current_date,
  duration_months integer not null check (duration_months >= 0),
  ends_at date not null,
  created_at timestamptz not null default now()
);

create index warranties_shop_idx on public.warranties (shop_id);
create index warranties_imei_idx on public.warranties (imei_or_serial);

-- ends_at is always derived from starts_at + duration_months, never set
-- directly by callers, so a plain column + trigger keeps it immutable-safe
-- (make_interval()/string concatenation aren't allowed in generated columns).
create or replace function public.set_warranty_ends_at()
returns trigger
language plpgsql
as $$
begin
  new.ends_at := new.starts_at + make_interval(months => new.duration_months);
  return new;
end;
$$;

create trigger warranties_set_ends_at
  before insert or update of starts_at, duration_months on public.warranties
  for each row execute function public.set_warranty_ends_at();

-- ---------------------------------------------------------------------
-- Stock movements & counter sales
-- ---------------------------------------------------------------------

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  product_unit_id uuid references public.product_units (id) on delete cascade,
  movement_type public.stock_movement_type not null,
  quantity_delta integer not null,
  reason text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  check (
    (variant_id is not null and product_unit_id is null)
    or (variant_id is null and product_unit_id is not null)
  )
);

create index stock_movements_shop_idx on public.stock_movements (shop_id, created_at desc);

create table public.counter_sales (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  subtotal_da integer not null check (subtotal_da >= 0),
  discount_da integer not null default 0 check (discount_da >= 0),
  total_da integer not null check (total_da >= 0),
  payment_mode text not null default 'especes' check (payment_mode = 'especes'),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index counter_sales_shop_idx on public.counter_sales (shop_id, created_at desc);

create table public.counter_sale_items (
  id uuid primary key default gen_random_uuid(),
  counter_sale_id uuid not null references public.counter_sales (id) on delete cascade,
  product_id uuid references public.products (id) on delete restrict,
  variant_id uuid references public.product_variants (id) on delete restrict,
  product_unit_id uuid references public.product_units (id) on delete restrict,
  name_snapshot text not null,
  unit_price_da integer not null check (unit_price_da >= 0),
  quantity integer not null default 1 check (quantity > 0),
  line_total_da integer not null check (line_total_da >= 0)
);

create index counter_sale_items_sale_idx on public.counter_sale_items (counter_sale_id);

-- ---------------------------------------------------------------------
-- Legal pages
-- ---------------------------------------------------------------------

create table public.legal_pages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  page_type public.legal_page_type not null,
  content_fr text not null default '',
  content_ar text not null default '',
  updated_at timestamptz not null default now(),
  unique (shop_id, page_type)
);
