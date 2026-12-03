import type { APIRoute } from 'astro'
import { supabase } from '../../../lib/supabase/client'

// Per-shop sitemap (spec requirement): home, catalogue, every published
// product, trade-in/repair/warranty entry points, and any legal page the
// shop has actually filled in.
export const GET: APIRoute = async ({ params, url }) => {
  const { slug } = params
  const { data: shops } = await supabase.rpc('public_get_shop', { p_slug: slug ?? '' })
  const shop = shops?.[0]
  if (!shop) return new Response('Not found', { status: 404 })

  const base = url.origin
  const shopBase = `${base}/s/${shop.slug}`

  const { data: products } = await supabase.rpc('public_list_products', { p_shop_id: shop.id })

  const staticUrls = [shopBase, `${shopBase}/garantie`, `${shopBase}/reprise`, `${shopBase}/reparation`]

  const legalTypes = ['privacy', 'terms', 'returns_warranty']
  const legalChecks = await Promise.all(
    legalTypes.map((t) => supabase.rpc('public_get_legal_page', { p_shop_id: shop.id, p_page_type: t as 'privacy' })),
  )
  const legalUrls = legalTypes.filter((_, i) => legalChecks[i].data?.[0]?.content_fr).map((t) => `${shopBase}/legal/${t}`)

  const productUrls = (products ?? []).map((p) => `${shopBase}/${p.slug}`)

  const urls = [...staticUrls, ...legalUrls, ...productUrls]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
