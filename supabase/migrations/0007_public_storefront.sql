-- Phase 6: read-only, SECURITY DEFINER RPCs for the anonymous public
-- storefront. No table grant is given to `anon` — only these functions,
-- each hand-picking the columns a visitor may see (an active shop's
-- published products only; never IMEI, cost price, source seller, or any
-- other internal field).

grant usage on schema public to anon;

create or replace function public.public_get_shop(p_slug text)
returns table (
  id uuid, slug text, name text, shop_type public.shop_type,
  logo_url text, banner_url text, primary_color text, address text,
  map_link text, phone text, whatsapp_phone text, instagram_url text,
  facebook_url text, default_locale text, min_free_delivery_da integer
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.slug, s.name, s.shop_type, s.logo_url, s.banner_url, s.primary_color,
         s.address, s.map_link, s.phone, s.whatsapp_phone, s.instagram_url, s.facebook_url,
         s.default_locale, s.min_free_delivery_da
  from public.shops s
  where s.slug = p_slug and s.status = 'active';
$$;

grant execute on function public.public_get_shop(text) to anon, authenticated;

create or replace function public.public_list_categories(p_shop_id uuid)
returns table (id uuid, slug text, name_fr text, name_ar text, sort_order integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.slug, c.name_fr, c.name_ar, c.sort_order
  from public.categories c
  join public.shop_categories sc on sc.category_id = c.id
  where sc.shop_id = p_shop_id and sc.active
  order by c.sort_order;
$$;

grant execute on function public.public_list_categories(uuid) to anon, authenticated;

create or replace function public.public_list_products(
  p_shop_id uuid,
  p_category_slug text default null,
  p_search text default null
)
returns table (
  id uuid, slug text, name text, description_fr text, description_ar text,
  condition public.product_condition, category_slug text, category_name_fr text,
  brand_name text, display_price_da integer, compare_at_price_da integer,
  is_featured boolean, image_url text, in_stock boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id, p.slug, p.name, p.description_fr, p.description_ar, p.condition,
    c.slug, c.name_fr, b.name,
    coalesce(
      (select min(v.price_da) from public.product_variants v
       where v.product_id = p.id and v.is_available and v.stock_quantity > 0),
      (select min(u.sale_price_da) from public.product_units u
       where u.product_id = p.id and u.status = 'en_stock'),
      p.base_price_da
    ) as display_price_da,
    p.compare_at_price_da,
    p.is_featured,
    (select pi.url from public.product_images pi where pi.product_id = p.id order by pi.sort_order limit 1),
    exists (
      select 1 from public.product_variants v
      where v.product_id = p.id and v.is_available and v.stock_quantity > 0
      union all
      select 1 from public.product_units u where u.product_id = p.id and u.status = 'en_stock'
      union all
      select 1 from public.products pp
      where pp.id = p.id
        and not exists (select 1 from public.product_variants v2 where v2.product_id = pp.id)
        and not exists (select 1 from public.product_units u2 where u2.product_id = pp.id)
    ) as in_stock
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.brands b on b.id = p.brand_id
  where p.shop_id = p_shop_id
    and p.is_published
    and (p_category_slug is null or c.slug = p_category_slug)
    and (p_search is null or p.name ilike '%' || p_search || '%')
  order by p.is_featured desc, p.sort_order, p.created_at desc;
$$;

grant execute on function public.public_list_products(uuid, text, text) to anon, authenticated;

create or replace function public.public_get_product(p_shop_id uuid, p_slug text)
returns table (
  id uuid, slug text, name text, description_fr text, description_ar text,
  condition public.product_condition, warranty_months integer, specs jsonb,
  category_name_fr text, brand_name text, base_price_da integer, compare_at_price_da integer
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.slug, p.name, p.description_fr, p.description_ar, p.condition,
         p.warranty_months, p.specs, c.name_fr, b.name, p.base_price_da, p.compare_at_price_da
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.brands b on b.id = p.brand_id
  where p.shop_id = p_shop_id and p.slug = p_slug and p.is_published;
$$;

grant execute on function public.public_get_product(uuid, text) to anon, authenticated;

create or replace function public.public_list_product_variants(p_product_id uuid)
returns table (
  id uuid, storage_gb integer, ram_gb integer, color text,
  price_da integer, compare_at_price_da integer, in_stock boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select v.id, v.storage_gb, v.ram_gb, v.color, v.price_da, v.compare_at_price_da,
         (v.is_available and v.stock_quantity > 0) as in_stock
  from public.product_variants v
  where v.product_id = p_product_id
  order by v.price_da;
$$;

grant execute on function public.public_list_product_variants(uuid) to anon, authenticated;

create or replace function public.public_list_product_images(p_product_id uuid)
returns table (url text, alt_text text)
language sql
stable
security definer
set search_path = public
as $$
  select pi.url, pi.alt_text from public.product_images pi
  where pi.product_id = p_product_id order by pi.sort_order;
$$;

grant execute on function public.public_list_product_images(uuid) to anon, authenticated;

create or replace function public.public_count_available_units(p_product_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer from public.product_units
  where product_id = p_product_id and status = 'en_stock';
$$;

grant execute on function public.public_count_available_units(uuid) to anon, authenticated;
