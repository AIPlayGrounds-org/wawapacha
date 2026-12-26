export type AssetReferences = {
  js: string[]
  css: string[]
}

function attribute(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1]
}

/** The scripts and stylesheets a page asks for, preloads included. */
export function htmlAssetReferences(html: string): AssetReferences {
  const js = new Set<string>()
  const css = new Set<string>()

  for (const [tag, element] of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
    if (element!.toLowerCase() === 'script') {
      const source = attribute(tag, 'src')
      if (source) js.add(source)
      continue
    }

    const rel = attribute(tag, 'rel')
    const href = attribute(tag, 'href')
    if (!href) continue
    if (rel === 'stylesheet') css.add(href)
    if (rel === 'modulepreload') js.add(href)
  }

  return { js: [...js], css: [...css] }
}

export type RouteBudget = {
  htmlBytes: number
  jsBytes: number
  cssBytes: number
}

export type Budget = {
  margin: number
  routes: Record<string, RouteBudget>
}

export type RouteCheck = {
  limits: RouteBudget
  failures: (keyof RouteBudget)[]
}

/** Return the inclusive size limits and the measured fields that exceed them. */
export function routeCheck(
  measured: RouteBudget,
  budgeted: RouteBudget,
  margin: number,
): RouteCheck {
  const keys = Object.keys(budgeted) as (keyof RouteBudget)[]
  const limits = Object.fromEntries(
    keys.map((key) => [key, Math.ceil(budgeted[key] * (1 + margin))]),
  ) as RouteBudget
  return { limits, failures: keys.filter((key) => measured[key] > limits[key]) }
}

/** Return a budget whose routes contain the latest measured sizes. */
export function updatedBudget(budget: Budget, measured: Record<string, RouteBudget>): Budget {
  return { margin: budget.margin, routes: measured }
}
