import { clipCard, clipCards, type ClipCard } from '~/data/claims'

/** A clip the wall stops on. Its words are the ones spoken in the clip, cut where the speaker pauses. */
export interface WallStop {
  readonly card: ClipCard
  readonly place?: string
  /** Who speaks or airs it: the text of the link to the video. */
  readonly source: string
  /** Who keeps the tape, or what else the viewer must know about the footage. */
  readonly note?: string
  /** The clip's square in the wall, counted row by row in the wide wall. The tall one keeps the order. */
  readonly cell: number
  /** The clip's range in `assets/tv/clips.mp4`, in seconds. */
  readonly from: number
  readonly to: number
  /** Each line with the second of the clip at which it starts. */
  readonly lines: readonly (readonly [second: number, text: string])[]
}

export const WALL_STOPS: readonly WallStop[] = [
  {
    card: clipCard('tv-1983-film-alcantarillado'),
    source: 'Documental del Gobierno',
    note: 'Archivo TV Piura',
    cell: 8,
    from: 0,
    to: 9.32,
    lines: [
      [0, 'Las redes de agua potable y alcantarillado resultaron insuficientes'],
      [5.1, 'para soportar la presión de estos enormes volúmenes de agua.'],
    ],
  },
  {
    card: clipCard('tv-1984-belaunde-muros'),
    place: 'río Piura',
    source: 'Mensaje del presidente Belaunde',
    note: 'Piura Nostalgia',
    cell: 16,
    from: 9.32,
    to: 18.32,
    lines: [
      [0, 'Con la magna obra de defensa del río Piura,'],
      [3.7, '60 kilómetros de muros de defensa de piedra.'],
    ],
  },
  {
    card: clipCard('tv-ap-1997-fujimori-drenaje'),
    place: 'Tumbes',
    source: 'Alberto Fujimori, AP',
    cell: 35,
    from: 18.32,
    to: 23.08,
    lines: [[0, 'El sistema de drenaje está funcionando bien.']],
  },
  {
    card: clipCards('tv-latina-1997-drenes')[0]!,
    place: 'Piura',
    source: 'Latina Noticias',
    cell: 28,
    from: 23.08,
    to: 32.6,
    lines: [
      [0, 'Los drenes no funcionaron.'],
      [
        2.1,
        'Algunos están inconclusos y otros han sido tapados irresponsablemente con arena y desperdicios.',
      ],
    ],
  },
  {
    card: clipCards('tv-america-1998-03-16-bolognesi')[1]!,
    place: 'Piura',
    source: 'América Noticias',
    note: 'archivo de Jorge Flores Gandelman',
    cell: 40,
    from: 32.6,
    to: 36.36,
    lines: [[0, 'Este es el segundo puente que pierde Piura en tan solo cuatro días.']],
  },
  {
    card: clipCards('tv-tvperu-2017-2400')[0]!,
    source: 'TV Perú',
    cell: 56,
    from: 36.36,
    to: 47.72,
    lines: [
      [0, 'La zona costera de nuestro país, incluido Lima,'],
      [3.7, 'no poseemos un sistema de alcantarillado y de drenaje adecuado'],
      [8.4, 'para soportar esas lluvias intensas.'],
    ],
  },
  {
    card: clipCard('tv-bdp-2026-sin-drenaje'),
    source: 'Buenos Días Perú',
    note: 'con imágenes de archivo',
    cell: 60,
    from: 47.72,
    to: 58.04,
    lines: [
      [0, 'El Perú creció, pero también creció el riesgo.'],
      [3.6, 'Hoy hay más casas en las riberas, más gente expuesta'],
      [7.9, 'y las mismas obras sin drenaje.'],
    ],
  },
]

/** One row of the wide wall per year. */
export const WALL_YEARS = ['1983', '1984', '1997', '1998', '2017', '2026'] as const

export type WallYear = (typeof WALL_YEARS)[number]

/** Every video the wall's squares come from, so no image on the page goes uncredited. */
export const WALL_FOOTAGE: readonly { year: string; source: string; videos: readonly string[] }[] =
  [
    { year: '1983', source: 'Documental del Gobierno, Archivo TV Piura', videos: ['44kmFwnJUz0'] },
    {
      year: '1984',
      source: 'Mensaje del presidente Belaunde, Piura Nostalgia',
      videos: ['0oT-y-vRdTM'],
    },
    { year: '1997', source: 'Latina Noticias', videos: ['kE22pgRvCXo'] },
    { year: '1997', source: 'AP', videos: ['6o-dJBASsWA'] },
    {
      year: '1998',
      source: 'América Noticias, archivo de Jorge Flores Gandelman',
      videos: ['wGb7Z4qDmEE', '0t5f-Di-jpo', 'hVor54bHayg'],
    },
    { year: '2017', source: 'TV Perú', videos: ['IPblSP_dUTQ'] },
    {
      year: '2026',
      source: 'Buenos Días Perú, con imágenes de archivo',
      videos: ['KV6zaHYQjU8'],
    },
  ]

/** The line being spoken `second` seconds into the clip. */
export const lineAt = (stop: WallStop, second: number) =>
  (stop.lines.findLast(([start]) => start <= second) ?? stop.lines[0]!)[1]

/** The squares of the last row this season has not filled yet. */
export const EMPTY_CELLS: readonly number[] = Array.from({ length: 11 }, (_, offset) => 61 + offset)

/** Where a square sits in a wall of 12 or 6 columns. */
export const place = (cell: number, columns: number) => ({
  column: cell % columns,
  row: Math.floor(cell / columns),
})

/** How far into `count` screens a reader is after scrolling `scrolled` pixels, in screens. */
export const progressAt = (scrolled: number, screenHeight: number, count: number) =>
  Math.max(0, Math.min(count - 1, scrolled / screenHeight))

/** The point of the wall in the middle of the view, and how much larger it is drawn. */
export interface Pose {
  readonly x: number
  readonly y: number
  readonly zoom: number
}

/** The camera pulls back at least this far on its way from one square to another. */
const PULL_BACK = 2.2
/** The camera rests near each stop and travels in the middle 40% of the scroll between two. */
const REST = 0.3

const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** The camera `share` of the way from one stop to the next. */
export const between = (a: Pose, b: Pose, share: number): Pose => {
  const t = smooth(Math.max(0, Math.min(1, (share - REST) / (1 - 2 * REST))))
  if (a.zoom === b.zoom) {
    const back = Math.max(0, Math.log(a.zoom / PULL_BACK))
    const pan = smooth(t)
    return {
      x: mix(a.x, b.x, pan),
      y: mix(a.y, b.y, pan),
      zoom: a.zoom * Math.exp(-back * Math.sin(Math.PI * t)),
    }
  }
  // In or out of one square: this keeps a single point of the wall fixed on screen.
  const zoom = Math.exp(mix(Math.log(a.zoom), Math.log(b.zoom), t))
  const pan = (1 / zoom - 1 / a.zoom) / (1 / b.zoom - 1 / a.zoom)
  return { x: mix(a.x, b.x, pan), y: mix(a.y, b.y, pan), zoom }
}
