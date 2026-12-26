import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { htmlAssetReferences, routeCheck, updatedBudget } from '../scripts/budget-assets'

describe('budget limits', () => {
  const budgeted = { htmlBytes: 1000, jsBytes: 2000, cssBytes: 10 }

  it('allows each size up to its budget plus the margin, rounded up', () => {
    const check = routeCheck({ htmlBytes: 1150, jsBytes: 2300, cssBytes: 12 }, budgeted, 0.15)

    expect(check.limits).toEqual({ htmlBytes: 1150, jsBytes: 2300, cssBytes: 12 })
    expect(check.failures).toEqual([])
  })

  it('names every size over its limit', () => {
    const check = routeCheck({ htmlBytes: 1151, jsBytes: 2000, cssBytes: 13 }, budgeted, 0.15)

    expect(check.failures).toEqual(['htmlBytes', 'cssBytes'])
  })

  it('replaces the routes with the measured sizes and keeps the margin', () => {
    const measured = { '/': { htmlBytes: 1, jsBytes: 2, cssBytes: 3 } }

    expect(updatedBudget({ margin: 0.15, routes: { '/old': budgeted } }, measured)).toEqual({
      margin: 0.15,
      routes: measured,
    })
  })
})

describe('budget asset references', () => {
  it('counts scripts, their preloads and stylesheets without counting data-src', () => {
    const fixture = readFileSync(resolve(process.cwd(), 'test/fixtures/budget.html'), 'utf8')

    expect(htmlAssetReferences(fixture)).toEqual({
      js: ['/wawapacha/_astro/preloaded.js', '/wawapacha/_astro/entry.js'],
      css: ['/wawapacha/_astro/page.css'],
    })
  })
})
