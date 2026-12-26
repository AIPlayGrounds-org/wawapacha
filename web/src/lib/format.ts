const degreesFormat = new Intl.NumberFormat('es', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const anomalyFormat = new Intl.NumberFormat('es', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

const dayFormat = new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' })
const dayMonthFormat = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
const monthFormat = new Intl.DateTimeFormat('es', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const noon = (date: string) => new Date(`${date}T12:00:00Z`)

/** «27,5»: one decimal and no plus sign, for a value the sentence already places. */
export const formatDegrees = (value: number) => degreesFormat.format(value).replace('-', '−')

/** «+0,5» or «−0,5»: one decimal and the typographic minus. */
export const formatAnomaly = (value: number) => anomalyFormat.format(value).replace('-', '−')

/** «1 181»: thousands apart by a space that never breaks the line. */
export const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/gu, '\u00a0')

/** «28 de septiembre de 2026», from YYYY-MM-DD. */
export const formatDay = (date: string) => dayFormat.format(noon(date))

/** «21 de octubre», from YYYY-MM-DD, when the sentence already gives the year. */
export const formatDayMonth = (date: string) => dayMonthFormat.format(noon(date))

/** «septiembre de 2026», from YYYY-MM. */
export const formatMonth = (month: string) => monthFormat.format(noon(`${month}-01`))

/** A source's date at the precision it was given: a day, a month or a year. */
export const formatPublished = (date: string) => {
  if (date.length === 4) return date
  return date.length === 7 ? formatMonth(date) : formatDay(date)
}
