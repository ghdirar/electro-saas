-- Demonstration seed (spec requirement): 3 fictional shops covering the
-- three shop_type variants, with products/variants/images and FR/AR text,
-- so the storefront and e2e tests have something real to browse without
-- needing to create data by hand first. Applied automatically by
-- `supabase db reset` (local only - never run against production).
--
-- Deliberately does NOT create any auth.users / shop_members rows: Supabase
-- Auth user creation goes through GoTrue's own password hashing, not a
-- plain SQL insert, so a "fake owner account" here would be fragile and
-- version-dependent. To test the shop admin side against this seed, sign
-- up for real via /admin/login, then (as documented in README.md) insert
-- yourself into shop_members for one of these shop ids.
--
-- Images: picsum.photos (free placeholder service, no attribution required)
-- - fine for a local demo seed, never meant to represent real product photos.

insert into public.shops (id, slug, name, shop_type, address, phone, whatsapp_phone, default_locale, primary_color) values
  ('00000000-0000-0000-0000-00000000d001', 'phone-store-dz', 'Phone Store DZ', 'telephones', 'Rue Didouche Mourad, Alger', '0550123456', '0550123456', 'fr', '#2563eb'),
  ('00000000-0000-0000-0000-00000000d002', 'infotech-alger', 'InfoTech Alger', 'informatique', 'Cité 1000 Logements, Oran', '0660234567', '0660234567', 'fr', '#16a34a'),
  ('00000000-0000-0000-0000-00000000d003', 'atelier-repair-phone', 'Atelier Répar''Phone', 'accessoires_reparation', 'Boulevard Zighout Youcef, Constantine', '0770345678', '0770345678', 'fr', '#ea580c')
on conflict (id) do nothing;

insert into public.shop_categories (shop_id, category_id, active)
select s.id, c.id, true
from public.shops s
join public.categories c on (
  (s.slug = 'phone-store-dz' and c.slug in ('telephones', 'accessoires'))
  or (s.slug = 'infotech-alger' and c.slug in ('ordinateurs', 'tablettes', 'accessoires'))
  or (s.slug = 'atelier-repair-phone' and c.slug in ('reparation', 'accessoires'))
)
where s.id in ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000d003')
on conflict do nothing;

insert into public.shop_opening_hours (shop_id, weekday, is_closed, open_time, close_time)
select s.id, d.weekday, (d.weekday = 5), '09:00', '18:00'
from public.shops s
cross join (select generate_series(0, 6) as weekday) d
where s.id in ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000d003')
on conflict (shop_id, weekday) do nothing;

insert into public.delivery_zones (shop_id, wilaya_code, wilaya_name_fr, wilaya_name_ar, price_da, free_above_da) values
  ('00000000-0000-0000-0000-00000000d001', '16', 'Alger', 'الجزائر', 500, 20000),
  ('00000000-0000-0000-0000-00000000d001', '31', 'Oran', 'وهران', 800, 20000),
  ('00000000-0000-0000-0000-00000000d002', '31', 'Oran', 'وهران', 500, 30000),
  ('00000000-0000-0000-0000-00000000d002', '16', 'Alger', 'الجزائر', 900, 30000)
on conflict (shop_id, wilaya_code) do nothing;

insert into public.legal_pages (shop_id, page_type, content_fr, content_ar) values
  ('00000000-0000-0000-0000-00000000d001', 'privacy', 'Nous collectons uniquement les informations nécessaires au traitement de votre commande (nom, téléphone, adresse). Ces données ne sont jamais partagées avec des tiers.', 'نجمع فقط المعلومات اللازمة لمعالجة طلبك (الاسم، الهاتف، العنوان). لا تتم مشاركة هذه البيانات مع أي طرف ثالث.'),
  ('00000000-0000-0000-0000-00000000d001', 'terms', 'Les prix affichés sont en dinars algériens (DA) et incluent les taxes applicables. Le paiement se fait à la livraison ou au retrait en magasin.', 'الأسعار المعروضة بالدينار الجزائري وتشمل الضرائب المطبقة. الدفع عند الاستلام أو عند الاستلام من المتجر.'),
  ('00000000-0000-0000-0000-00000000d001', 'returns_warranty', 'Les articles neufs bénéficient de la garantie constructeur. Les articles d''occasion sont garantis contre les pannes pendant la durée indiquée sur la fiche produit.', 'تستفيد المنتجات الجديدة من ضمان الشركة المصنعة. المنتجات المستعملة مضمونة ضد الأعطال خلال المدة المحددة في صفحة المنتج.')
on conflict (shop_id, page_type) do nothing;

-- Phone Store DZ: new + second-hand phones, accessories
insert into public.products (id, shop_id, category_id, brand_id, slug, name, description_fr, description_ar, condition, base_price_da, warranty_months, is_published, is_featured)
select '00000000-0000-0000-0000-00000000d101'::uuid, '00000000-0000-0000-0000-00000000d001'::uuid, c.id, b.id, 'samsung-galaxy-s23', 'Samsung Galaxy S23', 'Smartphone Samsung Galaxy S23, écran AMOLED 6.1", triple capteur photo.', 'هاتف سامسونج جالاكسي S23، شاشة AMOLED مقاس 6.1 بوصة، ثلاث كاميرات.', 'neuf'::public.product_condition, 95000, 12, true, true
from public.categories c, public.brands b where c.slug = 'telephones' and b.slug = 'samsung'
union all
select '00000000-0000-0000-0000-00000000d102'::uuid, '00000000-0000-0000-0000-00000000d001'::uuid, c.id, b.id, 'iphone-13-occasion', 'iPhone 13 (occasion, grade A)', 'iPhone 13 reconditionné, état impeccable, batterie 90%+.', 'آيفون 13 مجدد، حالة ممتازة، البطارية بحالة جيدة 90%+.', 'occasion'::public.product_condition, 68000, 6, true, true
from public.categories c, public.brands b where c.slug = 'telephones' and b.slug = 'apple'
union all
select '00000000-0000-0000-0000-00000000d103'::uuid, '00000000-0000-0000-0000-00000000d001'::uuid, c.id, b.id, 'xiaomi-redmi-note-12', 'Xiaomi Redmi Note 12', 'Excellent rapport qualité-prix, écran 120Hz, charge rapide 33W.', 'أداء ممتاز بسعر مناسب، شاشة 120 هرتز، شحن سريع 33 واط.', 'neuf'::public.product_condition, 32000, 12, true, false
from public.categories c, public.brands b where c.slug = 'telephones' and b.slug = 'xiaomi'
union all
select '00000000-0000-0000-0000-00000000d104'::uuid, '00000000-0000-0000-0000-00000000d001'::uuid, c.id, b.id, 'coque-silicone-universelle', 'Coque silicone universelle', 'Protection silicone souple, plusieurs coloris disponibles.', 'غطاء سيليكون مرن، عدة ألوان متوفرة.', 'neuf'::public.product_condition, 1200, 0, true, false
from public.categories c, public.brands b where c.slug = 'accessoires' and b.slug = 'generique'
on conflict (id) do nothing;

insert into public.product_variants (product_id, storage_gb, ram_gb, color, price_da, stock_quantity) values
  ('00000000-0000-0000-0000-00000000d101', 128, 8, 'Noir', 95000, 5),
  ('00000000-0000-0000-0000-00000000d101', 256, 8, 'Vert', 102000, 3),
  ('00000000-0000-0000-0000-00000000d103', 128, 6, 'Bleu', 32000, 10),
  ('00000000-0000-0000-0000-00000000d104', null, null, 'Noir', 1200, 50),
  ('00000000-0000-0000-0000-00000000d104', null, null, 'Transparent', 1200, 30)
on conflict do nothing;

insert into public.product_units (shop_id, product_id, imei, grade, battery_health_pct, sale_price_da, status) values
  ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d102', '490154203237518', 'A', 91, 68000, 'en_stock'),
  ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d102', '490154203247517', 'B', 85, 62000, 'en_stock')
on conflict do nothing;

insert into public.product_images (product_id, url, alt_text, sort_order) values
  ('00000000-0000-0000-0000-00000000d101', 'https://picsum.photos/seed/s23/800/800', 'Samsung Galaxy S23', 0),
  ('00000000-0000-0000-0000-00000000d102', 'https://picsum.photos/seed/iphone13/800/800', 'iPhone 13', 0),
  ('00000000-0000-0000-0000-00000000d103', 'https://picsum.photos/seed/redminote12/800/800', 'Xiaomi Redmi Note 12', 0),
  ('00000000-0000-0000-0000-00000000d104', 'https://picsum.photos/seed/coque/800/800', 'Coque silicone', 0)
on conflict do nothing;

-- InfoTech Alger: laptops, tablets
insert into public.products (id, shop_id, category_id, brand_id, slug, name, description_fr, description_ar, condition, base_price_da, warranty_months, is_published, is_featured)
select '00000000-0000-0000-0000-00000000d201'::uuid, '00000000-0000-0000-0000-00000000d002'::uuid, c.id, b.id, 'hp-pavilion-15', 'HP Pavilion 15', 'Ordinateur portable 15.6", Intel Core i5, 8 Go RAM, 512 Go SSD.', 'حاسوب محمول 15.6 بوصة، معالج Intel Core i5، ذاكرة 8 جيجا، تخزين SSD 512 جيجا.', 'neuf'::public.product_condition, 145000, 24, true, true
from public.categories c, public.brands b where c.slug = 'ordinateurs' and b.slug = 'hp'
union all
select '00000000-0000-0000-0000-00000000d202'::uuid, '00000000-0000-0000-0000-00000000d002'::uuid, c.id, b.id, 'dell-inspiron-14', 'Dell Inspiron 14', 'Portable léger et polyvalent, idéal pour la bureautique et les études.', 'حاسوب محمول خفيف ومتعدد الاستخدامات، مثالي للمكتب والدراسة.', 'neuf'::public.product_condition, 128000, 24, true, false
from public.categories c, public.brands b where c.slug = 'ordinateurs' and b.slug = 'dell'
union all
select '00000000-0000-0000-0000-00000000d203'::uuid, '00000000-0000-0000-0000-00000000d002'::uuid, c.id, b.id, 'lenovo-tab-m10', 'Lenovo Tab M10', 'Tablette 10.1", parfaite pour le streaming et la lecture.', 'لوحي 10.1 بوصة، مثالي للبث والقراءة.', 'neuf'::public.product_condition, 28000, 12, true, false
from public.categories c, public.brands b where c.slug = 'tablettes' and b.slug = 'lenovo'
on conflict (id) do nothing;

insert into public.product_variants (product_id, storage_gb, ram_gb, color, price_da, stock_quantity) values
  ('00000000-0000-0000-0000-00000000d201', 512, 8, 'Argent', 145000, 4),
  ('00000000-0000-0000-0000-00000000d202', 256, 8, 'Gris', 128000, 6),
  ('00000000-0000-0000-0000-00000000d203', 64, 4, 'Gris', 28000, 8)
on conflict do nothing;

insert into public.product_images (product_id, url, alt_text, sort_order) values
  ('00000000-0000-0000-0000-00000000d201', 'https://picsum.photos/seed/hppavilion/800/800', 'HP Pavilion 15', 0),
  ('00000000-0000-0000-0000-00000000d202', 'https://picsum.photos/seed/dellinspiron/800/800', 'Dell Inspiron 14', 0),
  ('00000000-0000-0000-0000-00000000d203', 'https://picsum.photos/seed/lenovotab/800/800', 'Lenovo Tab M10', 0)
on conflict do nothing;

-- Atelier Répar'Phone: repair-focused shop, a couple of accessory products too
insert into public.products (id, shop_id, category_id, brand_id, slug, name, description_fr, description_ar, condition, base_price_da, warranty_months, is_published, is_featured)
select '00000000-0000-0000-0000-00000000d301', '00000000-0000-0000-0000-00000000d003', c.id, b.id, 'chargeur-rapide-33w', 'Chargeur rapide 33W', 'Chargeur secteur avec câble USB-C, compatible la plupart des smartphones récents.', 'شاحن سريع مع كابل USB-C، متوافق مع معظم الهواتف الذكية الحديثة.', 'neuf', 2500, 3, true, true
from public.categories c, public.brands b where c.slug = 'accessoires' and b.slug = 'generique'
on conflict (id) do nothing;

insert into public.product_variants (product_id, color, price_da, stock_quantity) values
  ('00000000-0000-0000-0000-00000000d301', 'Blanc', 2500, 20)
on conflict do nothing;

insert into public.product_images (product_id, url, alt_text, sort_order) values
  ('00000000-0000-0000-0000-00000000d301', 'https://picsum.photos/seed/chargeur/800/800', 'Chargeur rapide 33W', 0)
on conflict do nothing;
