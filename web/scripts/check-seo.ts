import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { PUBLIC_ROUTES, siteUrl, SOCIAL_IMAGE } from '../src/lib/site'

const output = resolve(import.meta.dir, '../dist')
const read = (path: string) => readFile(join(output, path), 'utf8')

const find = (text: string, pattern: RegExp, label: string): string => {
  const value = pattern.exec(text)?.[1]
  if (!value) throw new Error(`missing ${label}`)
  return value
}

const assertEqual = (actual: string, expected: string, label: string) => {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`)
}

const meta = (html: string, route: string) => (name: string) =>
  find(
    html,
    new RegExp(`<meta (?:name|property)="${name}" content="([^"]+)"`),
    `${name} on ${route}`,
  )

const checkSitemap = async () => {
  const sitemap = await read('sitemap.xml')
  const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address)
  assertEqual(addresses.join(' '), PUBLIC_ROUTES.map(siteUrl).join(' '), 'sitemap addresses')

  const robots = await read('robots.txt')
  const listed = find(robots, /^Sitemap: (.+)$/m, 'the Sitemap line of robots.txt')
  assertEqual(listed, siteUrl('/sitemap.xml'), 'robots.txt sitemap')
}

const checkRoute = async (route: string) => {
  const html = await read(join(route, 'index.html'))
  const metaOf = meta(html, route)

  assertEqual(find(html, /<html[^>]+lang="([^"]+)"/, `lang on ${route}`), 'es-PE', `${route} lang`)
  const title = find(html, /<title>([^<]+)<\/title>/, `title on ${route}`)
  const description = metaOf('description')
  const canonical = find(html, /<link rel="canonical" href="([^"]+)"/, `canonical on ${route}`)

  assertEqual(canonical, siteUrl(route), `${route} canonical`)
  assertEqual(metaOf('og:url'), siteUrl(route), `${route} og:url`)
  metaOf('twitter:card')
  for (const network of ['og', 'twitter']) {
    assertEqual(metaOf(`${network}:title`), title, `${route} ${network}:title`)
    assertEqual(metaOf(`${network}:description`), description, `${route} ${network}:description`)
    assertEqual(metaOf(`${network}:image`), siteUrl(SOCIAL_IMAGE), `${route} ${network}:image`)
  }
  console.log(`${route} SEO metadata ok`)
}

await readFile(join(output, SOCIAL_IMAGE))
await checkSitemap()
for (const route of PUBLIC_ROUTES) await checkRoute(route)
