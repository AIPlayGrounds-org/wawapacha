import { expect, it } from 'vitest'
import { GET } from '../src/pages/tumbes.csv'
import { comparison } from '~/story/tumbes'

it('compares the same six months and reports gaps in El Tigre observations', () => {
  expect(comparison).toEqual([
    {
      year: 2017,
      temperature: 28.9,
      flow: 1010.3,
      missing: 0,
      rainAffected: 19993,
      rainDestroyed: 54,
      floodReports: 5,
      floodAffected: 500,
      floodDestroyed: 0,
    },
    {
      year: 2023,
      temperature: 28.7,
      flow: 1085.8,
      missing: 5,
      rainAffected: 10876,
      rainDestroyed: 319,
      floodReports: 3,
      floodAffected: 0,
      floodDestroyed: 0,
    },
  ])
})

it('keeps the two INDECI hazard categories separate in the monthly download', async () => {
  const lines = (await GET().text()).trim().split('\r\n')
  expect(lines).toHaveLength(13)
  expect(lines[5].split(',').slice(4)).toEqual(['9', '2032', '0', '1', '500', '0'])
  expect(lines[12].split(',')[0]).toBe('2023-06')
})
