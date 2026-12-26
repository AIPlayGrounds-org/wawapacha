/**
 * The plot's geometry, shared by the page the build writes and the script that animates it.
 * Both axes run from 0 to 100, so the same chart fits any screen.
 */
export interface PlotPoint {
  readonly day: number
  readonly value: number
}

const DAYS = 365
const COLDEST = 19
const WARMEST = 30

export const plotX = (day: number) => (day / DAYS) * 100

export const plotY = (value: number) => ((WARMEST - value) / (WARMEST - COLDEST)) * 100

export const polyline = (points: readonly PlotPoint[]) =>
  points.map(({ day, value }) => `${plotX(day).toFixed(2)},${plotY(value).toFixed(2)}`).join(' ')

/** The line up to `day`. Its last point sits on the line between two weeks. */
export const until = (points: readonly PlotPoint[], day: number): PlotPoint[] => {
  const drawn = points.filter((point) => point.day <= day)
  const before = drawn.at(-1)
  const after = points[drawn.length]
  if (!before || !after) return drawn

  const share = (day - before.day) / (after.day - before.day)
  return [...drawn, { day, value: before.value + (after.value - before.value) * share }]
}
