import { ui } from '@risinghq/ui/astro'
import { defineConfig } from 'astro/config'
import { BASE, homeAnchor, ORIGIN } from './src/lib/site'

export default defineConfig({
  site: ORIGIN,
  base: BASE,
  trailingSlash: 'always',
  integrations: [ui()],

  // Obsidian's presentation plugin already uses port 3000.
  server: { port: 3100 },

  // Pages that earlier versions of the site had, sent to the step that now tells the same.
  redirects: {
    '/historico': homeAnchor('enero-1983'),
    '/aprende': homeAnchor('umbral'),
    '/territorio': homeAnchor('regiones-titulo'),
    '/rios': homeAnchor('regiones-titulo'),
  },

  vite: {
    build: {
      // A poster or a clip inside the HTML would load before its step is on screen.
      assetsInlineLimit: (file) => (file.includes('/assets/') ? false : undefined),
    },
  },
})
