import { claim, paperCard, type PaperCard } from '~/generated/claims'
import { loadDataset } from '~/lib/datasets'
import { seasonDay, seasonOf } from '~/lib/season'

interface RiverSeason {
  readonly season: number
  readonly flows: readonly (number | null)[]
}

export interface Reading {
  readonly date: string
  readonly day: number
  readonly flow: number
  readonly card: PaperCard
}

/** The flow from which SENAMHI puts El Tigre in its red threshold. */
export const RED_THRESHOLD = 1000

const seasons: readonly RiverSeason[] = loadDataset('senamhi-caudal-tumbes').records.map(
  ({ start, flow_m3s: flows }) => ({ season: seasonOf(start), flows }),
)

const dateOf = (season: number, day: number) =>
  new Date(Date.UTC(season, 6, 1 + day)).toISOString().slice(0, 10)

/** The highest day of the series. */
export const record = seasons
  .flatMap(({ season, flows }) =>
    flows.map((flow, day) => ({ season, flow: flow ?? 0, date: dateOf(season, day) })),
  )
  .reduce((highest, item) => (item.flow > highest.flow ? item : highest))

export const recordSeason = seasons.find(({ season }) => season === record.season)!
export const otherSeasons = seasons.filter(({ season }) => season !== record.season)

/** Of the first red day of each season, the one that came soonest after 1 July. */
const earliestRed = seasons
  .map(({ season, flows }) => ({
    season,
    day: flows.findIndex((flow) => flow !== null && flow >= RED_THRESHOLD),
  }))
  .filter(({ day }) => day >= 0)
  .reduce((soonest, item) => (item.day < soonest.day ? item : soonest))

export const earliestRedDate = dateOf(earliestRed.season, earliestRed.day)

/** «1 657,71», as the claims write it. */
const written = (flow: number) =>
  flow
    .toFixed(2)
    .replace('.', ',')
    .replace(/^(\d)(?=\d{3},)/u, '$1 ')

/** What the gauge read at one hour of `date`. The claim must state that number. */
const readingOf = (id: Parameters<typeof paperCard>[0], date: string, flow: number): Reading => {
  if (!claim(id).replaceAll('\u00a0', ' ').includes(written(flow)))
    throw new Error(`Claim ${id} does not say ${written(flow)}`)
  return { date, day: seasonDay(date), flow, card: paperCard(id) }
}

/** This season's published readings of El Tigre. The daily series ends in December 2025. */
export const readings: readonly Reading[] = [
  readingOf('infobae-2026-11-17-tumbes', '2026-11-17', 840.83),
  readingOf('larepublica-2026-11-27-tumbes', '2026-11-27', 1575.49),
  readingOf('elpuerto-2026-12-05-tumbes', '2026-12-05', 1657.71),
  readingOf('larepublica-2026-12-06-tumbes', '2026-12-06', 811.93),
]

/** The season's first reading over the red threshold. */
export const firstRed = readings.find(({ flow }) => flow >= RED_THRESHOLD)!

export const highestReading = readings.reduce((highest, item) =>
  item.flow > highest.flow ? item : highest,
)

/** How many days of a season the gauge has no value for. */
export const missingDaysOf = (year: number) =>
  seasons.find(({ season }) => season === year)!.flows.filter((flow) => flow === null).length
