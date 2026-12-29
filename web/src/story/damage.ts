import records from '~/generated/indeci.json'

type Counts = [number, number, number]
type Damage = { rain: Counts; flood: Counts }
const totals: Record<string, number[]> = records
export const departments = [...new Set(Object.keys(totals).map((key) => key.split('/')[0]))].sort(
  (a, b) => a.localeCompare(b, 'es'),
)

export function damageOf(department: string, month: string): Damage | null {
  if (month < '2003-01' || month > '2023-12' || !departments.includes(department)) return null
  const [r, a, d, f, b, e] = totals[department + '/' + month] ?? [0, 0, 0, 0, 0, 0]
  return { rain: [r, a, d], flood: [f, b, e] }
}
