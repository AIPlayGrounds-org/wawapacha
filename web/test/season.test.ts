import { describe, expect, it } from 'vitest'
import { loadDataset } from '~/lib/datasets'
import {
  type SeasonWeek,
  formatSeason,
  normalCurve,
  pointAt,
  seasonDay,
  seasonOf,
  seasonPoints,
  shapeSeasons,
} from '~/lib/season'

const week = (start: string, sst: number, normal: number): SeasonWeek => ({ start, sst, normal })

describe('season axis', () => {
  it('starts a season in July and counts days from 1 July', () => {
    expect(seasonOf('2026-07-01')).toBe(2026)
    expect(seasonOf('2027-06-30')).toBe(2026)
    expect(seasonOf('2026-06-30')).toBe(2025)
    expect(seasonDay('2026-07-01')).toBe(0)
    expect(seasonDay('2026-11-18')).toBe(140)
    expect(seasonDay('2028-06-30')).toBe(364)
    expect(formatSeason(2026)).toBe('2026–27')
  })
})

describe('season data', () => {
  it('keeps the named seasons and the latest two, and derives the normal', () => {
    const { records } = loadDataset('noaa-cpc-nino-weekly')
    const weeks = shapeSeasons(records, [1982])
    const latest = seasonOf(weeks.at(-1)!.start)
    const source = records.find((record) => record.start === weeks[0]!.start)!

    expect(new Set(weeks.map(({ start }) => seasonOf(start)))).toEqual(
      new Set([1982, latest - 1, latest]),
    )
    expect(weeks[0]!.normal).toBeCloseTo(source.nino_1_2_sst! - source.nino_1_2_anomaly!, 5)
  })

  it('finds the week near a day and orders the normal by season day', () => {
    const weeks = [
      week('2025-11-19', 21.4, 21.9),
      week('2026-03-04', 26.6, 26.5),
      week('2026-09-30', 26.2, 20.0),
      week('2026-11-18', 27.5, 21.8),
    ]
    const season = seasonPoints(weeks, 2026)

    expect(pointAt(season, 141)?.value).toBe(27.5)
    expect(pointAt(season, 150)).toBeNull()
    expect(normalCurve(weeks).map(({ value }) => value)).toEqual([20.0, 21.8, 21.9, 26.5])
  })
})
