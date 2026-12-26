import { plotX, plotY, until, type PlotPoint } from '~/lib/plot'

interface WallSource {
  readonly video: string
  readonly poster: string
  readonly columns: number
}

interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

const CELLS = 72
const CELLS_PER_YEAR = 12

/** The last five squares are empty: this season's footage has not happened yet. */
const FILLED_CELLS = 67

/**
 * Where each row of the wall lands: a season, and the share of its line the row covers. 1983 and
 * 1984 are one El Niño seen twice, and 1997 and 1998 are the two halves of another. This year's
 * row has no landing: its line comes later in the story, so its squares fade where they are.
 */
const LANDINGS = [
  { season: 1982, from: 0, to: 364 },
  { season: 1982, from: 0, to: 364 },
  { season: 1997, from: 0, to: 180 },
  { season: 1997, from: 180, to: 364 },
  { season: 2016, from: 0, to: 364 },
] as const

const DOT_SIZE = 6

/** The buttons and the space above them. */
const BUTTONS_HEIGHT = 84

const WORDS_GAP = 24

const smooth = (share: number) => share * share * (3 - 2 * share)
const mix = (from: number, to: number, share: number) => from + (to - from) * share

/** Draws the TV wall, and sends each square to its season's line when the story starts. */
export const createWall = (
  canvas: HTMLCanvasElement,
  plot: HTMLElement,
  openingWords: HTMLElement,
  linesBySeason: ReadonlyMap<number, readonly PlotPoint[]>,
) => {
  const sources = JSON.parse(canvas.dataset.wall!) as Record<'wide' | 'tall', WallSource>
  const source = window.matchMedia('(max-width: 700px), (max-aspect-ratio: 1/1)').matches
    ? sources.tall
    : sources.wide
  const rows = CELLS / source.columns
  const context = canvas.getContext('2d')!

  const poster = new Image()
  poster.src = source.poster

  // A loaded video that never played draws nothing, so with reduced motion it must not load.
  const video = document.createElement('video')
  video.preload = 'none'
  video.src = source.video
  video.muted = true
  video.loop = true
  video.playsInline = true

  const resize = () => {
    const density = Math.min(window.devicePixelRatio, 2)
    canvas.width = canvas.clientWidth * density
    canvas.height = canvas.clientHeight * density
    context.setTransform(density, 0, 0, density, 0, 0)
  }

  /**
   * A square in the opening. The wall runs from edge to edge, between the words and the buttons.
   * A short window gets shorter squares.
   */
  const homeOf = (cell: number): Box => {
    const width = canvas.clientWidth / source.columns
    const bottom = canvas.clientHeight - BUTTONS_HEIGHT
    const free = bottom - openingWords.offsetTop - openingWords.offsetHeight - WORDS_GAP
    const height = Math.min((width * 9) / 16, free / rows)
    return {
      x: (cell % source.columns) * width,
      y: bottom - (rows - Math.floor(cell / source.columns)) * height,
      width,
      height,
    }
  }

  const landingOf = (cell: number): Box | undefined => {
    const row = LANDINGS[Math.floor(cell / CELLS_PER_YEAR)]
    if (!row) return undefined

    const { season, from, to } = row
    const day = mix(from, to, ((cell % CELLS_PER_YEAR) + 0.5) / CELLS_PER_YEAR)
    const value = until(linesBySeason.get(season)!, day).at(-1)!.value
    return {
      x: plot.offsetLeft + (plotX(day) / 100) * plot.offsetWidth - DOT_SIZE / 2,
      y: plot.offsetTop + (plotY(value) / 100) * plot.offsetHeight - DOT_SIZE / 2,
      width: DOT_SIZE,
      height: (DOT_SIZE * 9) / 16,
    }
  }

  /** `share` goes from 0, the whole wall, to 1, when every square is on its line. */
  const draw = (share: number) => {
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    if (share >= 1) return

    const picture = video.readyState >= 2 ? video : poster
    const pictureWidth = picture === video ? video.videoWidth : poster.naturalWidth
    const pictureHeight = picture === video ? video.videoHeight : poster.naturalHeight
    if (!pictureWidth) return

    const cellWidth = pictureWidth / source.columns
    const cellHeight = pictureHeight / rows

    for (let cell = 0; cell < FILLED_CELLS; cell++) {
      // The squares leave one after another, so the eye can follow a row into its line.
      const delay = ((cell % CELLS_PER_YEAR) / CELLS_PER_YEAR) * 0.35
      const own = smooth(Math.max(0, Math.min(1, (share - delay) / 0.65)))
      const home = homeOf(cell)
      const landing = landingOf(cell)
      const target = landing ?? home
      const width = mix(home.width, target.width, own)
      const height = mix(home.height, target.height, own)
      // A square of another shape shows the middle of its picture instead of squeezing it.
      const shownHeight = Math.min(cellHeight, (cellWidth * height) / width)

      context.globalAlpha = landing ? 1 : 1 - own
      context.drawImage(
        picture,
        (cell % source.columns) * cellWidth,
        Math.floor(cell / source.columns) * cellHeight + (cellHeight - shownHeight) / 2,
        cellWidth,
        shownHeight,
        mix(home.x, target.x, own),
        mix(home.y, target.y, own),
        width,
        height,
      )
    }
    context.globalAlpha = 1
  }

  const setPlaying = (playing: boolean) => {
    if (!playing) video.pause()
    // A browser that refuses to play leaves the poster, which shows the same wall.
    else if (video.paused) video.play().catch(() => {})
  }

  return { draw, resize, setPlaying }
}
