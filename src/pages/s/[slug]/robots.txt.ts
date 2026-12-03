import type { APIRoute } from 'astro'

// Per-shop robots.txt (spec requirement): storefront is crawlable, /admin
// stays out regardless of which shop's domain/path it's reached through.
export const GET: APIRoute = async ({ params, url }) => {
  const { slug } = params
  const body = `User-agent: *
Disallow: /admin
Sitemap: ${url.origin}/s/${slug}/sitemap.xml
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
