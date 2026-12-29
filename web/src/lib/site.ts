/** GitHub Pages serves the site from the repository's name. */
export const ORIGIN = 'https://aiplaygrounds-org.github.io'
export const BASE = '/wawapacha'

export const PUBLIC_ROUTES = ['/', '/historia/', '/compara/', '/archivo/', '/metodologia/'] as const

export type PublicRoute = (typeof PUBLIC_ROUTES)[number]

export const SOCIAL_IMAGE = '/og-image.png'

/** A path inside the site, such as `/favicon.ico`, as the browser asks for it. */
export const sitePath = (path: string) => `${BASE}${path}`

export const siteUrl = (path: string) => `${ORIGIN}${sitePath(path)}`

export const homeAnchor = (id: string) =>
  `${sitePath(id === 'regiones-titulo' ? '/' : '/historia/')}#${id}`

export const ISSUES = 'https://github.com/AIPlayGrounds-org/wawapacha/issues'
export const ENFEN_COMMUNIQUES = 'https://enfen.imarpe.gob.pe/comunicados/'
export const SENAMHI_WARNINGS = 'https://www.senamhi.gob.pe/?p=aviso-meteorologico'
