import {
  normalCurve,
  pointAt,
  seasonDay,
  seasonOf,
  seasonPoints,
  shapeSeasons,
  type SeasonPoint,
} from '~/lib/season'
import { loadDataset } from '~/lib/datasets'

/** The seasons the story compares, by the year they start in. The latest one is this year's. */
export const PAST_SEASONS = [1982, 1997, 2016] as const

const { records } = loadDataset('noaa-cpc-nino-weekly')
const weeks = shapeSeasons(records, PAST_SEASONS)

export const latestWeek = weeks.at(-1)!
export const thisSeason = seasonOf(latestWeek.start)
export const normal = normalCurve(weeks)

export const seasons: readonly { season: number; points: SeasonPoint[] }[] = [
  ...PAST_SEASONS,
  thisSeason,
].map((season) => ({ season, points: seasonPoints(weeks, season) }))

/** The week of `season` nearest to a day of the year, such as `12-09`. */
export const weekOf = (season: number, date: string): SeasonPoint => {
  const points = seasons.find((item) => item.season === season)!.points
  const point = pointAt(points, seasonDay(date))
  if (!point) throw new Error(`season ${season} has no week near ${date}`)
  return point
}

/** How far a date's week was above the normal of that week, in °C. */
export const aboveNormal = (season: number, date: string) =>
  weekOf(season, date).value - pointAt(normal, seasonDay(date))!.value

/** The warmest week since the series starts, in 1981. The later one when two tie. */
export const warmestWeek = records.reduce(
  (warmest, { start, nino_1_2_sst: sst }) =>
    sst !== null && sst >= warmest.sst ? { start, sst } : warmest,
  { start: '', sst: -Infinity },
)
