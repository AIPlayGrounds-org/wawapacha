import { stat, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { BASE, PUBLIC_ROUTES, sitePath } from '../src/lib/site'
import {
  htmlAssetReferences,
  routeCheck,
  updatedBudget,
  type Budget,
  type RouteBudget,
} from './budget-assets'

const output = resolve(import.meta.dir, '../dist')
const budgetPath = resolve(import.meta.dir, '../performance-budget.json')

const outputPath = (address: string) => {
  if (!address.startsWith(sitePath('/'))) {
    throw new Error(`Built file is outside ${sitePath('/')}: ${address}`)
  }
  return join(output, address.slice(BASE.length))
}

const size = async (path: string) => (await stat(path)).size

const totalSize = async (addresses: string[]) => {
  const sizes = await Promise.all(addresses.map((address) => size(outputPath(address))))
  return sizes.reduce((total, bytes) => total + bytes, 0)
}

const measure = async (route: string): Promise<RouteBudget> => {
  const page = join(output, route, 'index.html')
  const { js, css } = htmlAssetReferences(await readFile(page, 'utf8'))

  return {
    htmlBytes: await size(page),
    jsBytes: await totalSize(js),
    cssBytes: await totalSize(css),
  }
}

const measureAll = async () =>
  Object.fromEntries(
    await Promise.all(PUBLIC_ROUTES.map(async (route) => [route, await measure(route)] as const)),
  )

const budget = JSON.parse(await readFile(budgetPath, 'utf8')) as Budget
const measured = await measureAll()

if (process.argv.includes('--update')) {
  await Bun.write(budgetPath, `${JSON.stringify(updatedBudget(budget, measured), null, 2)}\n`)
  console.log(`Wrote ${PUBLIC_ROUTES.length} routes to performance-budget.json`)
  process.exit(0)
}

for (const route of PUBLIC_ROUTES) {
  const budgeted = budget.routes[route]
  if (!budgeted) {
    console.log(`${route} has no budget; run bun run check:budget --update`)
    process.exitCode = 1
    continue
  }

  const sizes = measured[route]!
  const { limits, failures } = routeCheck(sizes, budgeted, budget.margin)
  const line = (Object.keys(limits) as (keyof RouteBudget)[]).map(
    (key) => `${key}=${sizes[key]}/${limits[key]} ${failures.includes(key) ? 'FAIL' : 'ok'}`,
  )
  console.log(`${route} ${line.join(' ')}`)
  if (failures.length > 0) process.exitCode = 1
}
