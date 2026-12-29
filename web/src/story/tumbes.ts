import { loadDataset } from '~/lib/datasets'

export const indeciWorkbook =
  'https://www.gob.pe/rails/active_storage/blobs/redirect/eyJfcmFpbHMiOnsiZGF0YSI6MzAzODAwLCJwdXIiOiJibG9iX2lkIn19--d7276880525254f681445e578d81f2628f00086b/BD_2003-2023_14JUNIO2024_FINAL.xlsx'

// INDECI, Tumbes, January through June. Each tuple contains the number of
// SINPAD reports, affected homes and destroyed homes for one month.
const damage = [
  {
    year: 2017,
    rain: [
      [19, 1831, 2],
      [29, 5638, 12],
      [47, 9119, 35],
      [18, 1373, 5],
      [9, 2032, 0],
      [2, 0, 0],
    ],
    flood: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [1, 500, 0],
      [0, 0, 0],
    ],
  },
  {
    year: 2023,
    rain: [
      [2, 14, 0],
      [14, 217, 8],
      [63, 7577, 266],
      [18, 2498, 32],
      [6, 241, 3],
      [3, 329, 10],
    ],
    flood: [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [3, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
  },
] as const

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
