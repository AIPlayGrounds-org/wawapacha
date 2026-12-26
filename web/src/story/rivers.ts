import { claim } from '~/generated/claims'
import { loadDataset } from '~/lib/datasets'

/**
 * What ENFEN expects of the rivers, by CHIRPS department code. It is written by
 * hand from claim `enfen-co22-rivers`, so a new communiqué needs a new summary.
 */
const SUMMARISED = { number: 22, year: 2026 }
const EXPECTED: Readonly<Record<string, string>> = {
  PE24: 'en los ríos de Tumbes hasta marzo',
  PE20: 'en los ríos de Piura hasta marzo',
  PE14: 'en los ríos de Lambayeque hasta marzo',
  PE15: 'en los ríos de Lima desde enero de 2027',
  PE11: 'en los ríos de Ica desde enero de 2027',
}

/** The gauge at El Tigre is the only one with verified flows this year. */
const MEASURED: Readonly<Record<string, readonly string[]>> = {
  PE24: [claim('infobae-2026-11-17-tumbes'), claim('andina-2026-02-19-tumbes-rojo')],
}

const nameOf = ({ number, year }: { number: number; year: number }) => `N° ${number}-${year}`

const expectedIn = (code: string) => {
  const where = EXPECTED[code]
  return where
    ? `En su comunicado ${nameOf(SUMMARISED)}, ENFEN prevé caudales muy sobre lo normal ${where}.`
    : `El comunicado ${nameOf(SUMMARISED)} de ENFEN no nombra esta región al hablar de ríos.`
}

export const riversOf = (code: string): string[] => [expectedIn(code), ...(MEASURED[code] ?? [])]

const [latest] = loadDataset('enfen-communique').records
const isNewer =
  latest.year > SUMMARISED.year ||
  (latest.year === SUMMARISED.year && latest.number > SUMMARISED.number)

/** The latest communiqué, when it came out after the one summarised here. */
export const newerCommunique = isNewer ? { name: nameOf(latest), url: latest.url } : null
