import { describe, expect, it } from 'vitest'
import { claim } from '~/generated/claims'
import type { ChirpsRecord, GridRecord } from '~/generated/dataset'
import { REGIONS, RAIN_PENTADS, coastalRain, regionRain, regionSea } from '~/lib/region'
import { riversOf } from '~/story/rivers'

const STARTS = ['2026-08-26', '2026-09-01', '2026-09-06', '2026-09-11', '2026-09-16', '2026-09-21']
const END = '2026-09-25'

/** Six pentads of one region, each with the same rain and normal. */
const pentads = (code: string, rain: number | null, normal: number): ChirpsRecord[] =>
  STARTS.map((start, index) => ({
    region: code,
    code,
    start,
    end:
      index === STARTS.length - 1
        ? END
        : new Date(Date.parse(STARTS[index + 1]!) - 86400000).toISOString().slice(0, 10),
    precipitation_mm: rain,
    anomaly_mm: rain === null ? null : rain - normal,
  }))

describe('regionRain', () => {
  it('sums the pentads and their normal over the whole span', () => {
    const rain = regionRain(pentads('PE24', 2, 0.5), 'PE24')

    expect(rain).toEqual({
      start: STARTS[0],
      end: END,
      total: 12,
      normal: 3,
      relation: 'above',
    })
  })

  it('calls a small gap normal in a dry month and in a wet one', () => {
    expect(regionRain(pentads('PE20', 0.2, 0.5), 'PE20')?.relation).toBe('normal')
    expect(regionRain(pentads('PE20', 35, 33), 'PE20')?.relation).toBe('normal')
  })

  it('calls a month well under its normal below', () => {
    expect(regionRain(pentads('PE13', 1, 4), 'PE13')?.relation).toBe('below')
  })

  it('gives nothing when a pentad is missing or has no value', () => {
    expect(regionRain(pentads('PE24', 2, 1).slice(1), 'PE24')).toBeNull()
    expect(regionRain(pentads('PE24', null, 1), 'PE24')).toBeNull()
    expect(regionRain(pentads('PE24', 2, 1), 'PE20')).toBeNull()
  })
})

describe('coastalRain', () => {
  it('keeps the newest pentads of the coastal regions only', () => {
    const older = { ...pentads('PE24', 1, 1)[0]!, start: '2026-08-21', end: '2026-08-25' }
    const inland = pentads('PE05', 1, 1)

    const rain = coastalRain([older, ...pentads('PE24', 1, 1), ...inland])

    expect(rain).toHaveLength(RAIN_PENTADS)
    expect(rain.every((record) => record.code === 'PE24')).toBe(true)
  })
})

describe('regionSea', () => {
  it('reads the sea cell nearest the region coast point', () => {
    const record = {
      start: '2026-11-24',
      end: '2026-11-24',
      lat: [-6, -4],
      lon: [-82, -81],
      anomaly: [
        [1, null],
        [2, 3],
      ],
    } as unknown as GridRecord

    expect(regionSea(record, REGIONS[0]!)?.value).toBe(3)
  })
})

describe('riversOf', () => {
  it('gives an outlook only to the regions the claim names or spans', () => {
    const covered = REGIONS.filter(({ code }) => riversOf(code)[0]!.includes('prevé'))

    expect(covered.map(({ name }) => name)).toEqual([
      'Tumbes',
      'Piura',
      'Lambayeque',
      'Lima',
      'Ica',
    ])
  })

  it.each([
    ['PE24', 'hasta marzo'],
    ['PE15', 'desde enero de 2027'],
  ])('keeps the date the claim gives for %s', (code, date) => {
    expect(claim('enfen-co22-rivers')).toContain(date)
    expect(riversOf(code)[0]).toContain(date)
  })
})

it('rejects a six-pentad window with a gap', () => {
  const rows = pentads('PE24', 2, 1)
  expect(regionRain([{ ...rows[0]!, end: '2026-08-30' }, ...rows.slice(1)], 'PE24')).toBeNull()
})
