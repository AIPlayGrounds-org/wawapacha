import { formatDegrees } from '~/lib/format'
import { plotX, plotY, polyline, until, type PlotPoint } from '~/lib/plot'
import { createWall } from './wall'

interface StoryData {
  readonly seasons: readonly { season: number; points: readonly PlotPoint[] }[]
  readonly beats: readonly {
    id: string
    drawn: Readonly<Record<number, number>>
    focus?: number
    threshold: boolean
    river?: string
  }[]
}

const LINE_MS = 1100
const FLIGHT_MS = 1700

/** The first of March, counted from July. The sea warms until about then. */
const PEAK_DAY = 243

/** Before mid-September a label on the left of its point would leave a phone's screen. */
const LEFT_LABEL_DAY = 75

/** The days of the line that a label on the left of its point can cover. */
const LABEL_DAYS = 45

/** How far the line passes above its last point under the label, as a share of the plot's height. */
const liftOver = (drawn: readonly PlotPoint[], end: PlotPoint) => {
  const covered = drawn.filter(({ day }) => day >= end.day - LABEL_DAYS)
  const highest = Math.max(...covered.map(({ value }) => value))
  return plotY(end.value) - plotY(highest)
}

const ease = (share: number) => 1 - (1 - share) ** 3

const one = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
const all = <T extends Element>(selector: string) => [...document.querySelectorAll<T>(selector)]

/** Runs the chart, the wall and the words from the reader's place in the track. */
export const startStage = () => {
  const { seasons, beats } = JSON.parse(one('#story-data').textContent!) as StoryData
  const track = one<HTMLElement>('[data-track]')
  const stage = one<HTMLElement>('[data-stage]')
  const plot = one<HTMLElement>('[data-plot]')
  const articles = all<HTMLElement>('[data-beat]')
  const ticks = all<HTMLElement>('[data-tick]')
  const back = one<HTMLButtonElement>('[data-go="-1"]')
  const next = one<HTMLButtonElement>('[data-go="1"]')
  const skip = one<HTMLButtonElement>('[data-skip]')
  const today = beats.findIndex((beat) => beat.id === 'hoy')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const lines = seasons.map(({ season, points }) => ({
    season,
    points,
    path: one<SVGPolylineElement>(`[data-season="${season}"]`),
    head: one<HTMLElement>(`[data-head="${season}"]`),
    from: 0,
    day: 0,
    to: 0,
  }))
  const wall = createWall(
    one<HTMLCanvasElement>('[data-wall]'),
    plot,
    one<HTMLElement>('.beat--opening .words'),
    new Map(seasons.map(({ season, points }) => [season, points])),
  )

  let active = -1
  let changedAt = 0
  let frame = 0
  /** How far the wall has flown into the lines, from 0 to 1. */
  let flight = 0
  let flightFrom = 0

  const stepHeight = () => (track.offsetHeight - stage.offsetHeight) / (beats.length - 1)

  const drawLine = (line: (typeof lines)[number]) => {
    const drawn = until(line.points, line.day)
    const end = drawn.at(-1)
    line.path.setAttribute('points', polyline(drawn))
    line.path.classList.toggle('is-hidden', line.day <= 0)
    line.head.classList.toggle('is-hidden', line.day <= 0)
    if (!end) return

    line.head.style.left = `${plotX(end.day)}%`
    line.head.style.top = `${plotY(end.value)}%`
    line.head.style.setProperty('--lift', liftOver(drawn, end).toFixed(2))
    line.head.classList.toggle('is-rising', end.day > LEFT_LABEL_DAY && end.day < PEAK_DAY)
    line.head.querySelector('[data-value]')!.textContent = `${formatDegrees(end.value)} °C`
  }

  const tick = (now: number) => {
    const elapsed = now - changedAt
    const flightTo = active === 0 ? 0 : 1
    flight = still
      ? flightTo
      : flightFrom + (flightTo - flightFrom) * Math.min(1, elapsed / FLIGHT_MS)
    wall.draw(flight)

    // The lines wait for the squares that turn into them.
    const wait = flightFrom < 1 && active > 0 ? FLIGHT_MS * 0.6 : 0
    const share = still ? 1 : ease(Math.max(0, Math.min(1, (elapsed - wait) / LINE_MS)))
    for (const line of lines) {
      line.day = line.from + (line.to - line.from) * share
      drawLine(line)
    }

    // The opening keeps drawing, since its wall is a video.
    const done = share >= 1 && flight === flightTo && active !== 0
    frame = done ? 0 : requestAnimationFrame(tick)
  }

  const playEvidence = () => {
    articles.forEach((article, index) => {
      const video = article.querySelector('video')
      if (!video) return
      if (index === active && !still) video.play().catch(() => {})
      else video.pause()
    })
  }

  const show = (index: number) => {
    if (index === active) return
    active = index
    changedAt = performance.now()
    flightFrom = flight

    const beat = beats[index]!
    for (const line of lines) {
      line.from = line.day
      line.to = beat.drawn[line.season] ?? 0
      const faint = beat.focus !== undefined && beat.focus !== line.season
      line.path.classList.toggle('is-faint', faint)
      line.head.classList.toggle('is-faint', faint)
    }

    if (beat.river) stage.dataset.river = beat.river
    else delete stage.dataset.river
    plot.toggleAttribute('data-threshold', beat.threshold)
    plot.toggleAttribute('data-evidence', articles[index]!.querySelector('figure') !== null)
    plot.style.opacity = index === 0 ? '0' : '1'
    articles.forEach((article, at) => article.classList.toggle('is-active', at === index))
    ticks.forEach((mark, at) => mark.classList.toggle('is-past', at <= index))
    back.disabled = index === 0
    next.disabled = index === beats.length - 1
    skip.disabled = index >= today
    wall.setPlaying(index === 0 && !still)
    playEvidence()

    if (!frame) frame = requestAnimationFrame(tick)
  }

  const follow = () => {
    const passed = window.scrollY - track.offsetTop
    show(Math.max(0, Math.min(beats.length - 1, Math.round(passed / stepHeight()))))
  }

  /** The chart animates the change, so the page itself jumps. */
  const go = (index: number) => {
    window.scrollTo({ top: track.offsetTop + index * stepHeight(), behavior: 'instant' })
  }

  /** The steps share one sticky screen, so the browser cannot scroll to the one a link names. */
  const goToLinked = () => {
    const linked = beats.findIndex((beat) => `#${beat.id}` === window.location.hash)
    if (linked >= 0) go(linked)
  }

  const toggleSound = (button: HTMLButtonElement) => {
    const video = button.closest('figure')!.querySelector('video')!
    video.muted = !video.muted
    button.textContent = video.muted ? 'Activar sonido' : 'Quitar sonido'
    button.setAttribute('aria-pressed', String(!video.muted))
    if (video.paused) video.play().catch(() => {})
  }

  back.addEventListener('click', () => go(active - 1))
  next.addEventListener('click', () => go(active + 1))
  skip.addEventListener('click', () => go(today))
  all<HTMLButtonElement>('[data-sound]').forEach((button) =>
    button.addEventListener('click', () => toggleSound(button)),
  )
  // A link reached by keyboard must be on the screen that is showing.
  articles.forEach((article, index) =>
    article.addEventListener('focusin', () => {
      if (index !== active) go(index)
    }),
  )
  window.addEventListener('scroll', follow, { passive: true })
  window.addEventListener('resize', () => {
    wall.resize()
    follow()
    if (!frame) frame = requestAnimationFrame(tick)
  })

  window.addEventListener('hashchange', goToLinked)

  wall.resize()
  goToLinked()
  follow()
}
