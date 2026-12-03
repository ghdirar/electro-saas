-- Phase 5: second-hand stock (product_units). IMEI is validated server-side
-- (format + Luhn checksum), since the public storefront never sees it and
-- the admin UI's client-side check is only a convenience, not a guarantee.
-- Unit status changes are logged to stock_movements automatically, so
-- every shop keeps an audit trail of stock in/out without the admin UI
-- having to orchestrate two writes itself.

create or replace function public.is_valid_imei(p_imei text)
returns boolean
language plpgsql
immutable
as $$
declare
  total integer := 0;
  digit integer;
  double_it boolean := false;
  i integer;
begin
  if p_imei !~ '^[0-9]{15}$' then
    return false;
  end if;

  for i in reverse length(p_imei)..1 loop
    digit := substring(p_imei from i for 1)::integer;
    if double_it then
      digit := digit * 2;
      if digit > 9 then
        digit := digit - 9;
      end if;
    end if;
    total := total + digit;
    double_it := not double_it;
  end loop;

  return total % 10 = 0;
end;
$$;

alter table public.product_units
  add constraint product_units_imei_luhn check (public.is_valid_imei(imei));

create or replace function public.log_product_unit_stock_movement()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.stock_movements (shop_id, product_unit_id, movement_type, quantity_delta, created_by)
    values (new.shop_id, new.id, 'entree', 1, auth.uid());
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'vendu' and old.status <> 'vendu' then
      insert into public.stock_movements (shop_id, product_unit_id, movement_type, quantity_delta, created_by)
      values (new.shop_id, new.id, 'vente', -1, auth.uid());
    elsif old.status = 'vendu' and new.status <> 'vendu' then
      insert into public.stock_movements (shop_id, product_unit_id, movement_type, quantity_delta, created_by)
      values (new.shop_id, new.id, 'ajustement', 1, auth.uid());
    end if;
  end if;

  return new;
end;
$$;

create trigger product_units_log_stock_movement
  after insert or update of status on public.product_units
  for each row execute function public.log_product_unit_stock_movement();
