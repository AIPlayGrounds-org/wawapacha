import { loadDataset } from '~/lib/datasets'
import { regionRain } from '~/lib/region'
import { damageOf } from './damage'
import { thisSeason } from './seasons'

const sea = loadDataset('noaa-cpc-nino-weekly').records
const flow = loadDataset('senamhi-caudal-tumbes').records
const precipitation = loadDataset('chirps').records
const plain = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
export const years = Array.from({ length: thisSeason - 1981 }, (_, i) => thisSeason - i)

function peaks(year: number, index: number) {
  const start = Date.UTC(year, 6 + index)
  const end = Date.UTC(year, 7 + index)
  const month = new Date(start).toISOString().slice(0, 7)
  const temperatures = sea
    .filter((row) => row.start.startsWith(month))
    .map((row) => row.nino_1_2_sst)
    .filter((t) => t !== null)
  const season = flow.find((row) => row.start === year + '-07-01')
  const offset = (start - Date.UTC(year, 6)) / 86400000
  const days = (end - start) / 86400000
  const values = season?.flow_m3s.slice(offset, offset + days).filter((v) => v !== null) ?? []
  return {
    month,
    temperature: temperatures.length ? Math.max(...temperatures) : null,
    weeks: temperatures.length,
    flow: values.length ? Math.max(...values) : null,
    missing: season ? days - values.length : null,
  }
}

const calendar = years.map((year) => Array.from({ length: 12 }, (_, index) => peaks(year, index)))

export function ledger(department: string) {
  const records = precipitation.filter((row) => plain(row.region) === plain(department))
  const byMonth = Map.groupBy(records, (row) => row.start.slice(0, 7))
  return calendar.map((season) =>
    season.map(({ month, temperature, weeks, flow, missing }) => {
      const rows = byMonth.get(month)
      const rain = rows && regionRain(rows, rows[0].code)
      const damage = damageOf(department, month)
      const local = department === 'TUMBES'
      return {
        month,
        values: [
          temperature,
          rain?.total ?? null,
          local ? flow : null,
          ...(damage?.rain ?? [null, null, null]),
          ...(damage?.flood ?? [null, null, null]),
          weeks || null,
          local ? missing : null,
        ],
      }
    }),
  )
}
