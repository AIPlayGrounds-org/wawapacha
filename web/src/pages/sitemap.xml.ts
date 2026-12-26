import type { APIRoute } from 'astro'
import { PUBLIC_ROUTES, siteUrl } from '~/lib/site'

const entries = PUBLIC_ROUTES.map((route) => `  <url><loc>${siteUrl(route)}</loc></url>`)

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`

export const GET: APIRoute = () =>
  new Response(sitemap, { headers: { 'content-type': 'application/xml' } })
