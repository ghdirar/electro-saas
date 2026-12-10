-- Requested feature: besides the existing `condition` enum (neuf / occasion
-- / reconditionne) and `product_units.grade` (A/B/C, used/IMEI items only),
-- shops selling phones, laptops etc. want a single 1-10 "état" rating on the
-- product itself to summarize its overall condition for the storefront.
alter table public.products
  add column condition_rating smallint
  check (condition_rating is null or condition_rating between 1 and 10);

-- public_get_product/public_list_products are `returns table (...)` RPCs:
-- Postgres doesn't allow CREATE OR REPLACE to add an output column, so both
-- are dropped and recreated with `condition_rating` added next to the
-- existing `condition` column.
drop function public.public_get_product(uuid, text);

create function public.public_get_product(p_shop_id uuid, p_slug text)
returns table (
  id uuid, slug text, name text, description_fr text, description_ar text,
  condition public.product_condition, condition_rating smallint, warranty_months integer, specs jsonb,
  category_name_fr text, brand_name text, base_price_da integer, compare_at_price_da integer
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.slug, p.name, p.description_fr, p.description_ar, p.condition, p.condition_rating,
         p.warranty_months, p.specs, c.name_fr, b.name, p.base_price_da, p.compare_at_price_da
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.brands b on b.id = p.brand_id
  where p.shop_id = p_shop_id and p.slug = p_slug and p.is_published;
$$;

grant execute on function public.public_get_product(uuid, text) to anon, authenticated;

drop function public.public_list_products(uuid, text, text);

create function public.public_list_products(
  p_shop_id uuid,
  p_category_slug text default null,
  p_search text default null
)
returns table (
  id uuid, slug text, name text, description_fr text, description_ar text,
  condition public.product_condition, condition_rating smallint, category_slug text, category_name_fr text,
  brand_name text, display_price_da integer, compare_at_price_da integer,
  is_featured boolean, image_url text, in_stock boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id, p.slug, p.name, p.description_fr, p.description_ar, p.condition, p.condition_rating,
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
