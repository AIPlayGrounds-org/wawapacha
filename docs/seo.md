# Search metadata

The public routes are `PUBLIC_ROUTES` in [`site.ts`](../web/src/lib/site.ts),
which also holds the site's origin and base path. Each page passes its Spanish
title, description and route to [`Page.astro`](../web/src/layouts/Page.astro),
which writes the title, description, canonical URL and the Open Graph and
Twitter tags.

The build writes `/sitemap.xml` and `/robots.txt` from
[`sitemap.xml.ts`](../web/src/pages/sitemap.xml.ts) and
[`robots.txt.ts`](../web/src/pages/robots.txt.ts). The sitemap lists the public
routes. `robots.txt` allows crawling and points to the sitemap.

The social image is [`og-image.png`](../web/public/og-image.png), 1200×630. It
shows the question and the lines of the past years, with no reading that would
go out of date.

## Check

```sh
cd web
bun run build
bun run check:seo
```

[`check-seo.ts`](../web/scripts/check-seo.ts) verifies, for every public route,
the language, the title, description, Open Graph and Twitter tags, the social
image and the canonical URL. It also verifies that the sitemap lists exactly the
public routes and that `robots.txt` names the sitemap.
