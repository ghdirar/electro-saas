-- Baseline global brands, so a shop's product form isn't empty on day one.
-- Super-admin-managed (see brands_write policy); shops can add more later
-- by asking the super admin, or this list grows via a future admin screen.
insert into public.brands (slug, name) values
  ('samsung', 'Samsung'),
  ('apple', 'Apple'),
  ('xiaomi', 'Xiaomi'),
  ('infinix', 'Infinix'),
  ('oppo', 'Oppo'),
  ('huawei', 'Huawei'),
  ('lenovo', 'Lenovo'),
  ('hp', 'HP'),
  ('dell', 'Dell'),
  ('asus', 'Asus'),
  ('sony', 'Sony'),
  ('nintendo', 'Nintendo'),
  ('generique', 'Générique / sans marque')
on conflict (slug) do nothing;
