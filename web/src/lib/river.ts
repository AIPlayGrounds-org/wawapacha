/** The river chart's geometry. Its horizontal axis is the sea chart's: 365 days from 1 July. */

/** The top of the axis, in m³/s. */
const HIGHEST = 2400

/** One step of the drawing, in m³/s. It is about a pixel on a large screen. */
const STEP = 8

const DAYS = 365

export const RIVER_VIEW_BOX = `0 0 ${DAYS} ${HIGHEST / STEP}`

/** The distance from the top of the chart, in percent. */
export const riverY = (flow: number) => (1 - flow / HIGHEST) * 100

/**
 * The line of a season, one value per day. A day without a value breaks it.
 * The page holds 45 of these, so the path uses SVG's short forms: relative
 * steps, one `h` for days at the same height, and no letter between `l` steps.
 */
export const riverPath = (flows: readonly (number | null)[]) => {
  let path = ''
  let previous: number | null = null
  let flat = 0
  let inSteps = false

  const endFlat = () => {
    if (flat === 0) return
    path += `h${flat}`
    flat = 0
    inSteps = false
  }

  flows.slice(0, DAYS).forEach((flow, day) => {
    const y = flow === null ? null : Math.round((HIGHEST - flow) / STEP)

    if (y !== null && y === previous) {
      flat += 1
      return
    }

    endFlat()
    if (y !== null && previous === null) {
      path += `M${day} ${y}`
      inSteps = false
    } else if (y !== null && previous !== null) {
      const step = y - previous
      path += `${inSteps ? ' ' : 'l'}1${step < 0 ? '' : ' '}${step}`
      inSteps = true
    }
    previous = y
  })

  endFlat()
  return path
}
