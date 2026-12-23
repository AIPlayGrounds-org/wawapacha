import { clipCard, clipCards, paperCard, type ClipCard } from '~/data/claims'
import { marked, type Threaded } from '~/utils/threads'

/**
 * The page's newscast reels, in the order the script cuts them. A claim with more than one clip
 * card is indexed in registry order: tv-latina-1997-drenes is [drains, pumps], tv-tvperu-2017-2400
 * is [drainage, «el más brutal»] and tv-elcomercio-2023-lima-drenaje is [drainage, «nunca
 * aprendemos»].
 *
 * A card is marked with its thread the first time that thread appears in its block, as the script
 * places the marks.
 */
export const REELS = {
  panorama2017: [
    marked(clipCard('tv-panorama-2017-inesperadamente'), 'nadie'),
    marked(clipCard('tv-panorama-2017-huarmey'), 'motobombas'),
    clipCard('tv-panorama-2017-motobombas'),
    marked(clipCard('tv-panorama-2017-techos'), 'techo'),
  ],
  /** «Nadie lo esperaba», turned around: this time the word came early. */
  alerta2026: [
    marked(clipCard('tv-tvperu-2026-02-16-inminente'), 'nadie'),
    clipCard('tv-rpp-2026-02-24-alerta'),
  ],
  machines: [
    marked(clipCard('tv-rpp-2023-yaku-maquinaria'), 'motobombas'),
    clipCard('tv-rpp-2026-clamado'),
  ],
  lessons: [
    marked(clipCard('tv-1985-belaunde-leccion'), 'otraVez'),
    clipCard('tv-panorama-2017-ley-naturaleza'),
  ],
} satisfies Record<string, readonly Threaded[]>

/** Single clips the page sets alone, outside a reel. */
export const CLIPS = {
  pronostico1983: marked(clipCard('tv-1983-film-pronostico'), 'nadie'),
  motobombas1997: marked(clipCards('tv-latina-1997-drenes')[1]!, 'motobombas'),
  historia1998: marked(clipCard('tv-america-1998-03-12-historia'), 'rio'),
  brutal2017: marked(clipCards('tv-tvperu-2017-2400')[1]!, 'otraVez'),
  preparado2026: clipCard('tv-elcomercio-2026-11-21-preparado'),
  nuncaAprendemos: marked(clipCards('tv-elcomercio-2023-lima-drenaje')[1]!, 'otraVez'),
} satisfies Record<string, Threaded<ClipCard>>

/**
 * What television and the press said of the drains, decade after decade: the page sets the words
 * beside their squares of the wall, since the opening already plays the clips.
 */
const DRAIN_CARDS = [
  clipCard('tv-1983-film-alcantarillado'),
  clipCards('tv-latina-1997-drenes')[0]!,
  clipCards('tv-tvperu-2017-2400')[0]!,
  paperCard('elcomercio-2023-04-14-chilcal'),
  clipCards('tv-elcomercio-2023-lima-drenaje')[0]!,
  clipCard('tv-bdp-2026-sin-drenaje'),
]

/** The words of each drain card, in the same order. Each part between ` … ` is verbatim in its lift. */
const DRAIN_WORDS = [
  'insuficientes',
  'los drenes no funcionaron',
  'no poseemos … drenaje adecuado',
  'pide a gritos un dren pluvial',
  'sin drenaje para la lluvia',
  'sin drenaje',
]

/** The wall square of the same broadcast, or null where the wall has none. */
const DRAIN_CELLS = [8, 28, 56, null, null, 60]

/** The drain words collected since 1983, stacked as one column. */
export const DRAIN_COLUMN = DRAIN_CARDS.map((card, position) => ({
  year: card.published.slice(0, 4),
  words: DRAIN_WORDS[position]!,
  lift: card.lift,
  cell: DRAIN_CELLS[position]!,
}))
