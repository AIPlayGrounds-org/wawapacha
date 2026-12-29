import { damageOf } from './damage'
import { loadDataset } from '~/lib/datasets'

export const indeciWorkbook =
  'https://www.gob.pe/rails/active_storage/blobs/redirect/eyJfcmFpbHMiOnsiZGF0YSI6MzAzODAwLCJwdXIiOiJibG9iX2lkIn19--d7276880525254f681445e578d81f2628f00086b/BD_2003-2023_14JUNIO2024_FINAL.xlsx'

const damage = [2017, 2023].map((year) => {
  const rows = Array.from({ length: 6 }, (_, i) => damageOf('TUMBES', year + '-0' + (i + 1))!)
  return { year, rain: rows.map((row) => row.rain), flood: rows.map((row) => row.flood) }
})

const sea = loadDataset('noaa-cpc-nino-weekly').records
const river = loadDataset('senamhi-caudal-tumbes').records

export const months = damage.flatMap(({ year, rain, flood }) => {
  const season = river.find(({ start }) => start === `${year - 1}-07-01`)
  if (!season) throw new Error(`No El Tigre observations for ${year}`)

  return rain.map((rainCounts, index) => {
    const month = `${year}-${String(index + 1).padStart(2, '0')}`
    const temperatures = sea
      .filter(({ start }) => start.startsWith(month))
      .map((week) => week.nino_1_2_sst)
    const offset = (Date.UTC(year, index, 1) - Date.parse(season.start)) / 86400000
    const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate()
    const flows = season.flow_m3s.slice(offset, offset + length).filter((value) => value !== null)
    if (!temperatures.length || !flows.length)
      throw new Error(`Missing Tumbes observations for ${month}`)

    return {
      year,
      month,
      temperature: Math.max(...temperatures),
      flow: Math.max(...flows),
      missing: length - flows.length,
      rain: rainCounts,
      flood: flood[index],
    }
  })
})

export const comparison = damage.map(({ year }) => {
  const rows = months.filter((row) => row.year === year)
  const total = (hazard: 'rain' | 'flood', column: 0 | 1 | 2) =>
    rows.reduce((sum, row) => sum + row[hazard][column], 0)
  return {
    year,
    temperature: Math.max(...rows.map((row) => row.temperature)),
    flow: Math.max(...rows.map((row) => row.flow)),
    missing: rows.reduce((sum, row) => sum + row.missing, 0),
    rainAffected: total('rain', 1),
    rainDestroyed: total('rain', 2),
    floodReports: total('flood', 0),
    floodAffected: total('flood', 1),
    floodDestroyed: total('flood', 2),
  }
})
