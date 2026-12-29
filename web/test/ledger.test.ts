import { expect, it } from 'vitest'
import { GET, getStaticPaths } from '../src/pages/registro/[id].json'
import { years } from '~/story/ledger'

it('aligns July through June and keeps coverage gaps distinct from no reports', async () => {
  const paths = getStaticPaths()
  expect(paths).toHaveLength(25)
  const tumbes = await GET(paths.find((path) => path.props.department === 'TUMBES')!).json()
  const piura = await GET(paths.find((path) => path.props.department === 'PIURA')!).json()
  const season = years.indexOf(2016)
  expect(tumbes[season][0].month).toBe('2016-07')
  expect(tumbes[season][11].month).toBe('2017-06')
  expect(tumbes[season][6].values.slice(3, 9)).toEqual([19, 1831, 2, 0, 0, 0])
  expect(tumbes[season][6].values[2]).toBeGreaterThan(0)
  expect(piura[season][6].values[2]).toBeNull()
  expect(piura[season][6].values[0]).toBe(tumbes[season][6].values[0])
  expect(tumbes[years.indexOf(1997)][6].values.slice(3, 9)).toEqual(Array(6).fill(null))
})
