import type { APIRoute } from 'astro'
import { siteUrl } from '~/lib/site'

const robots = `User-agent: *
Allow: /

Sitemap: ${siteUrl('/sitemap.xml')}
`

export const GET: APIRoute = () => new Response(robots)
