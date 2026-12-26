import { loadDataset } from '~/lib/datasets'
import { formatAnomaly, formatCount, formatDay, formatDayMonth, formatDegrees } from '~/lib/format'
import { REGIONS, coastalRain, regionRain, regionSea, type Region } from '~/lib/region'
import { riversOf } from './rivers'

const list = new Intl.ListFormat('es', { type: 'conjunction' })

const sea = loadDataset('noaa-oisst').records[0]
const rain = coastalRain(loadDataset('chirps').records)

const millimetres = (value: number) => `${formatCount(Math.round(value))}\u00a0mm`

const seaOf = (region: Region) => {
  const cell = regionSea(sea, region)
  if (!cell) return null

  const gap = formatDegrees(Math.abs(cell.value))
  const state =
    gap === formatDegrees(0)
      ? 'en lo normal'
      : `a ${gap}\u00a0°C ${cell.value > 0 ? 'sobre' : 'bajo'} lo normal`

  return {
    anomaly: cell.value,
    label: `${formatAnomaly(cell.value)}\u00a0°C`,
    sentence: `El ${formatDay(sea.end)}, el mar frente a ${region.coast.name} estaba ${state}.`,
  }
}

const rainOf = (region: Region) => {
  const month = regionRain(rain, region.code)
  if (!month) return null

  const total = millimetres(month.total)
  const normal = millimetres(month.normal)

  return {
    ...month,
    totalLabel: total,
    normalLabel: normal,
    sentence: `Del ${formatDayMonth(month.start)} al ${formatDayMonth(month.end)} cayeron ${total}. Lo normal en esas fechas son ${normal}.`,
  }
}

/** The coast from north to south: each region's sea, rain and rivers. */
export const regions = REGIONS.map((region) => ({
  code: region.code,
  name: region.name,
  sea: seaOf(region),
  rain: rainOf(region),
  rivers: riversOf(region.code),
}))

const seaValues = regions.flatMap(({ sea }) => (sea ? [sea.anomaly] : []))
const rainValues = regions.flatMap(({ rain }) => (rain ? [rain.total, rain.normal] : []))

/** The sea's scale holds zero, so a colder region draws its bar to the left of it. */
const coldest = Math.min(0, ...seaValues)
const seaSpan = Math.max(0, ...seaValues) - coldest
const wettest = Math.max(1, ...rainValues)

/** A bar on the sea's scale, as shares of the column's width. */
export const seaBar = (anomaly: number) => ({
  start: (Math.min(0, anomaly) - coldest) / seaSpan,
  size: Math.abs(anomaly) / seaSpan,
})

/** A rain amount as a share of the column's width. */
export const rainShare = (amount: number) => amount / wettest

const rainier = regions.filter(({ rain }) => rain?.relation === 'above').map(({ name }) => name)
const span = regions.find(({ rain }) => rain)?.rain

export const regionsTitle = !span
  ? '¿Y en mi región?'
  : rainier.length === 0
    ? 'En ninguna región de la costa llovió más que lo normal'
    : `Ya llovió más que lo normal en ${list.format(rainier)}`

const warm = seaValues.filter((anomaly) => anomaly > 0).length
const warmCoast =
  warm === REGIONS.length
    ? 'frente a toda la costa'
    : `frente a ${warm} de las ${REGIONS.length} regiones de la costa`

export const regionsText = [
  `El ${formatDay(sea.end)}, el mar estaba más caliente que lo normal ${warmCoast}.`,
  span &&
    `La lluvia es la que cayó del ${formatDayMonth(span.start)} al ${formatDayMonth(span.end)}.`,
]
  .filter(Boolean)
  .join(' ')
