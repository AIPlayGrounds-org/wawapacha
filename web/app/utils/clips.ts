import { clipCard, clipCards, type ClipCard } from '~/data/claims'
import { marked, type Threaded } from '~/utils/threads'

/**
 * The page's clips, in the order the script cuts them. A claim with more than one clip card is
 * indexed in registry order: tv-latina-1997-drenes is [drains, pumps], tv-tvperu-2017-2400 opens
 * with the drains and tv-elcomercio-2023-lima-drenaje is [drainage, «nunca aprendemos»].
 *
 * A clip is marked with its thread the first time that thread appears in its block.
 */
export const CLIPS = {
  pronostico1983: marked(clipCard('tv-1983-film-pronostico'), 'nadie'),
  ciudad1983: clipCard('tv-piura-1983-prever'),
  motobombas1997: marked(clipCards('tv-latina-1997-drenes')[1]!, 'motobombas'),
  historia1998: marked(clipCard('tv-america-1998-03-12-historia'), 'rio'),
  quebro1998: clipCard('tv-ap-1998-quebro'),
  lodo2017: clipCard('tv-dw-2017-lodo'),
  combustible2017: marked(clipCard('tv-latina-2017-combustible'), 'motobombas'),
  lluvias2026: clipCard('tv-ap-2026-tumbes-lluvias'),
  estudio2026: clipCard('tv-tvperu-2026-estudio'),
  gobierno2023: clipCard('tv-panorama-2023-solucion'),
  succion2026: marked(clipCard('tv-elcomercio-2026-succion'), 'motobombas'),
  nuncaAprendemos: marked(clipCards('tv-elcomercio-2023-lima-drenaje')[1]!, 'otraVez'),
  silbato2026: clipCard('tv-latina-2026-silbato'),
} satisfies Record<string, Threaded<ClipCard>>

/**
 * What television said of the drains, decade after decade: the page sets the words beside their
 * squares of the wall, since the opening already plays the clips. Each part of `words` between
 * ` … ` is verbatim in the lift of its card, and `cell` is the square of the same broadcast.
 */
const DRAINS = [
  { card: clipCard('tv-1983-film-alcantarillado'), words: 'insuficientes', cell: 8 },
  { card: clipCards('tv-latina-1997-drenes')[0]!, words: 'los drenes no funcionaron', cell: 28 },
  {
    card: clipCards('tv-tvperu-2017-2400')[0]!,
    words: 'no poseemos … drenaje adecuado',
    cell: 56,
  },
  { card: clipCard('tv-bdp-2026-sin-drenaje'), words: 'sin drenaje', cell: 60 },
]

/** The drain words collected since 1983, stacked as one column. */
export const DRAIN_COLUMN = DRAINS.map(({ card, words, cell }) => ({
  year: card.published.slice(0, 4),
  words,
  lift: card.lift,
  cell,
}))
