import tiempo1983 from '~/assets/prints/el-tiempo-1983.webp?url'
import azucar from '~/assets/tv/azucar-1983.mp4?url'
import azucarPoster from '~/assets/tv/azucar-1983.jpg?url'
import centro from '~/assets/tv/centro-2017.mp4?url'
import centroPoster from '~/assets/tv/centro-2017.jpg?url'
import ciudad from '~/assets/tv/ciudad-1983.mp4?url'
import ciudadPoster from '~/assets/tv/ciudad-1983.jpg?url'
import colan from '~/assets/tv/colan-1983.mp4?url'
import colanPoster from '~/assets/tv/colan-1983.jpg?url'
import combustible from '~/assets/tv/combustible-2017.mp4?url'
import combustiblePoster from '~/assets/tv/combustible-2017.jpg?url'
import diciembre from '~/assets/tv/diciembre-2026.mp4?url'
import diciembrePoster from '~/assets/tv/diciembre-2026.jpg?url'
import historia from '~/assets/tv/historia-1998.mp4?url'
import historiaPoster from '~/assets/tv/historia-1998.jpg?url'
import merino from '~/assets/tv/merino-1998.mp4?url'
import merinoPoster from '~/assets/tv/merino-1998.jpg?url'
import motobombas from '~/assets/tv/motobombas-1997.mp4?url'
import motobombasPoster from '~/assets/tv/motobombas-1997.jpg?url'
import pronostico from '~/assets/tv/pronostico-1983.mp4?url'
import pronosticoPoster from '~/assets/tv/pronostico-1983.jpg?url'
import quebro from '~/assets/tv/quebro-1998.mp4?url'
import quebroPoster from '~/assets/tv/quebro-1998.jpg?url'
import { clipCard, clipCards, paperCard, type PaperCard } from '~/generated/claims'
import {
  formatCount,
  formatDay,
  formatDayMonth,
  formatDegrees,
  formatPublished,
} from '~/lib/format'
import { RAIN_THRESHOLD, seasonDay, seasonOf } from '~/lib/season'
import { earliestRedDate, firstRed, highestReading, record, RED_THRESHOLD } from './river'
import { aboveNormal, latestWeek, thisSeason, warmestWeek, weekOf } from './seasons'

export interface Evidence {
  readonly kind: 'clip' | 'print'
  readonly src: string
  readonly poster?: string
  readonly alt: string
  readonly quote: string
  readonly credit: string
  readonly href: string
}

/** One state of the chart, and the words that go with it. */
export interface Beat {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly source?: { readonly label: string; readonly href: string }
  readonly evidence?: Evidence
  /** The last day drawn of each season, by the year it starts in. A season left out is hidden. */
  readonly drawn: Readonly<Record<number, number>>
  /** The season the words are about. The others go faint. */
  readonly focus?: number
  /** Shows the line where heavy rain becomes likely. */
  readonly threshold: boolean
  /** Shows the river under the sea, on its record or on this year's readings. */
  readonly river?: 'record' | 'now'
}

const YEAR_END = 364

const evidenceOf = (
  card: PaperCard,
  media: Pick<Evidence, 'kind' | 'src' | 'poster' | 'alt'>,
): Evidence => ({
  ...media,
  quote: card.clip?.quote ?? card.lift,
  credit: `${card.outlet}, ${formatPublished(card.published)}`,
  href: card.href,
})

/** A moment of a past season: its line is drawn up to the date, over the seasons already told. */
const momentOf = (season: number, told: readonly number[]) => (date: string) => ({
  drawn: {
    ...Object.fromEntries(told.map((year) => [year, YEAR_END])),
    [season]: seasonDay(date),
  },
  focus: season,
  threshold: true,
})

const in1983 = momentOf(1982, [])
const in1998 = momentOf(1997, [1982])
const in2017 = momentOf(2016, [1982, 1997])

/** This year's line, drawn up to the latest week. */
const untilToday = {
  drawn: {
    1982: YEAR_END,
    1997: YEAR_END,
    2016: YEAR_END,
    [thisSeason]: seasonDay(latestWeek.start),
  },
  focus: thisSeason,
  threshold: true,
}

const THESIS = {
  label: 'Universidad de Piura, sobre las portadas de El Tiempo',
  href: 'https://pirhua.udep.edu.pe/backend/api/core/bitstreams/eab378af-7520-43d4-8ef6-a8f492f9f688/content',
}

const sameWeek1982 = weekOf(1982, `1982-${latestWeek.start.slice(5)}`)

/** The record since 1981, when this year holds it. */
const describeWarmest = () => {
  if (warmestWeek.start === latestWeek.start) return 'Ninguna semana desde 1981 fue más caliente.'
  if (seasonOf(warmestWeek.start) !== thisSeason) return ''
  return `La más caliente desde 1981 es la del ${formatDay(warmestWeek.start)}, con ${formatDegrees(warmestWeek.sst)} °C.`
}
const warmestNote = describeWarmest()

const flowOf = ({ flow }: { readonly flow: number }) => formatCount(Math.round(flow))

export const BEATS: readonly Beat[] = [
  {
    id: 'inicio',
    title: '¿Se parece este año a 1983, 1998 o 2017?',
    text: 'Cuarenta años de lluvia en la televisión peruana, y el mar que la trajo.',
    drawn: {},
    threshold: false,
  },
  {
    id: 'mar',
    title: 'Cada línea es un año de mar',
    text: 'Es la temperatura del agua frente a Ecuador y el norte del Perú, de julio a junio. La línea blanca es lo normal.',
    drawn: { 1982: YEAR_END, 1997: YEAR_END, 2016: YEAR_END },
    threshold: false,
  },
  {
    id: 'umbral',
    title: `Sobre ${RAIN_THRESHOLD} °C puede llover mucho`,
    text: 'Por debajo, la lluvia intensa es improbable, pero no imposible. En un año normal el mar apenas pasa esa línea en verano.',
    drawn: { 1982: YEAR_END, 1997: YEAR_END, 2016: YEAR_END },
    threshold: true,
  },
  {
    id: 'noviembre-1982',
    title: 'Noviembre de 1982: empieza a llover',
    text: `El mar está ${formatDegrees(aboveNormal(1982, '1982-11-28'))} °C más caliente que lo normal para esos días.`,
    ...in1983('1982-11-28'),
  },
  {
    id: 'navidad-1982',
    title: '«Como un aguinaldo de Navidad»',
    text: 'El río Piura vuelve a pasar bajo los puentes, tras unos diez años seco. El Tiempo lo celebra el 25 de diciembre.',
    source: THESIS,
    ...in1983('1982-12-25'),
  },
  {
    id: 'enero-1983',
    title: 'Un mes después, llueve 13 horas seguidas',
    text: '«Lluvia anegó las ciudades», titula El Tiempo el 27 de enero. Cayeron 68 milímetros: más de lo que llueve en Piura en un año normal.',
    source: THESIS,
    ...in1983('1983-01-27'),
  },
  {
    id: 'colan-1983',
    title: 'El mar también tumba casas',
    text: 'A fines de enero, un reporte desde la playa de Colán habla de olas de hasta siete metros y de por lo menos 40 casas dañadas.',
    evidence: evidenceOf(clipCard('tv-colan-1983-olas'), {
      kind: 'clip',
      src: colan,
      poster: colanPoster,
      alt: 'Casas de playa destrozadas en Colán, Piura, en 1983.',
    }),
    ...in1983('1983-01-31'),
  },
  {
    id: 'febrero-1983',
    title: '«No se hizo dique de defensa»',
    text: 'La portada del 6 de febrero ya cuenta 14 muertos por lluvias y desbordes.',
    evidence: evidenceOf(paperCard('eltiempo-1983-02-06-desbordes'), {
      kind: 'print',
      src: tiempo1983,
      alt: 'Portada de El Tiempo, de Piura, del 6 de febrero de 1983.',
    }),
    ...in1983('1983-02-06'),
  },
  {
    id: 'mayo-1983',
    title: 'En mayo llueve todas las noches',
    text: 'Piura evacúa y reubica a las familias inundadas. El día 7, el río llega a su máximo: 3 200 metros cúbicos por segundo.',
    evidence: evidenceOf(clipCard('tv-piura-1983-prever'), {
      kind: 'clip',
      src: ciudad,
      poster: ciudadPoster,
      alt: 'Calles inundadas de Piura en mayo de 1983.',
    }),
    ...in1983('1983-05-07'),
  },
  {
    id: 'lluvia-1983',
    title: 'Cuarenta años de lluvia en uno',
    text: 'En la ciudad de Piura caen 60 milímetros en un año normal. En 1983 cayeron 2 400.',
    evidence: evidenceOf(clipCard('tv-1983-film-pronostico'), {
      kind: 'clip',
      src: pronostico,
      poster: pronosticoPoster,
      alt: 'Zona inundada vista desde el aire, en un documental del gobierno de 1983.',
    }),
    ...in1983('1983-06-29'),
  },
  {
    id: 'azucar-1983',
    title: 'Azúcar en tabletas',
    text: 'En un puente de Piura, un vendedor ofrece 300 tabletas para endulzar la leche y el café. Dice que los comerciantes acaparan el azúcar.',
    evidence: evidenceOf(clipCard('tv-piura-1983-azucar'), {
      kind: 'clip',
      src: azucar,
      poster: azucarPoster,
      alt: 'Un vendedor muestra tabletas para endulzar a un grupo de personas en Piura, en 1983.',
    }),
    ...in1983('1983-06-29'),
  },
  {
    id: 'muertos-1983',
    title: '512 muertos, según el gobierno. 380, según la OPS',
    text: 'El gobierno dio su cifra el 28 de julio de 1983. La de la OPS es de 1998 y es preliminar.',
    ...in1983('1983-06-29'),
  },
  {
    id: 'julio-1997',
    title: 'Julio de 1997: el mar ya está 4 °C sobre lo normal',
    text: 'Bastan 2 °C para declarar un Niño, escribe el Instituto Geofísico del Perú el día 5.',
    source: {
      label: 'Instituto Geofísico del Perú, 5 de julio de 1997',
      href: 'https://repositorio.igp.gob.pe/bitstreams/0f44f604-6777-4978-9d0a-d97a42f45d53/download',
    },
    ...in1998('1997-07-31'),
  },
  {
    id: 'motobombas-1997',
    title: 'En Piura cavan zanjas para sacar el agua',
    text: 'El barrio San José es otra vez el más afectado, como en 1983. Los drenes no funcionaron: algunos quedaron a medio hacer.',
    evidence: evidenceOf(clipCards('tv-latina-1997-drenes')[1]!, {
      kind: 'clip',
      src: motobombas,
      poster: motobombasPoster,
      alt: 'Una zanja cavada a mano para sacar el agua, en Piura, en 1997.',
    }),
    ...in1998('1997-12-31'),
  },
  {
    id: 'merino-1998',
    title: 'Ignacio Merino amanece inundada',
    text: 'Es el verano de 1998. Los vecinos de esta urbanización de Piura caminan con el agua a la cintura.',
    evidence: evidenceOf(clipCard('tv-udep-1998-merino'), {
      kind: 'clip',
      src: merino,
      poster: merinoPoster,
      alt: 'Vecinos con el agua a la cintura en una calle de Piura, en 1998.',
    }),
    ...in1998('1998-02-28'),
  },
  {
    id: 'puentes-1998',
    title: 'Dos puentes en cuatro días',
    text: 'El 12 de marzo el río Piura llega a 4\u00a0424 metros cúbicos por segundo y destruye un puente. El 16 cae el Bolognesi, con gente y vehículos encima.',
    evidence: evidenceOf(clipCard('tv-america-1998-03-12-historia'), {
      kind: 'clip',
      src: historia,
      poster: historiaPoster,
      alt: 'El río Piura crecido junto a un puente, en marzo de 1998.',
    }),
    ...in1998('1998-03-16'),
  },
  {
    id: 'muertos-1998',
    title: '203 muertos hasta marzo de 1998',
    text: 'Es la cifra preliminar de la OPS para todo el Perú.',
    source: {
      label: 'OPS, documento CE122/10',
      href: 'https://www1.paho.org/english/gov/ce/ce122_10.pdf',
    },
    ...in1998('1998-03-31'),
  },
  {
    id: 'lago-1998',
    title: 'Un lago en el desierto',
    text: 'La lluvia deja en Sechura un lago de 80 por 40 kilómetros. Los agricultores que perdieron sus cultivos se ponen a pescar en él.',
    evidence: evidenceOf(clipCard('tv-ap-1998-quebro'), {
      kind: 'clip',
      src: quebro,
      poster: quebroPoster,
      alt: 'Pescadores en un bote sobre el lago de Sechura, en 1998.',
    }),
    ...in1998('1998-05-15'),
  },
  {
    id: 'diciembre-2016',
    title: 'Diciembre de 2016: el mar está casi normal',
    text: `Termina el año ${formatDegrees(aboveNormal(2016, '2016-12-28'))} °C por encima de lo normal para esos días.`,
    ...in2017('2016-12-28'),
  },
  {
    id: 'debil-2017',
    title: '«Un evento El Niño costero débil»',
    text: `Así lo califica el ENFEN el 2 de febrero. En cinco semanas el mar subió de ${formatDegrees(weekOf(2016, '2016-12-28').value)} a ${formatDegrees(weekOf(2016, '2017-02-01').value)} °C.`,
    source: {
      label: 'Comunicado ENFEN N° 03-2017',
      href: paperCard('enfen-co03-2017-debil').href,
    },
    ...in2017('2017-02-02'),
  },
  {
    id: 'merino-2017',
    title: 'Ignacio Merino, otra vez',
    text: 'Diecinueve años después, la misma urbanización amanece inundada. Hay tres motobombas, y ninguna tiene combustible.',
    evidence: evidenceOf(clipCard('tv-latina-2017-combustible'), {
      kind: 'clip',
      src: combustible,
      poster: combustiblePoster,
      alt: 'Una calle inundada de la urbanización Ignacio Merino, en Piura, en marzo de 2017.',
    }),
    ...in2017('2017-03-22'),
  },
  {
    id: 'centro-2017',
    title: 'El río entra al centro de Piura',
    text: 'El 27 de marzo el río Piura se desborda y llega hasta la Plaza de Armas.',
    evidence: evidenceOf(clipCard('tv-latina-2017-centro'), {
      kind: 'clip',
      src: centro,
      poster: centroPoster,
      alt: 'El río Piura desbordado sobre una avenida, el 27 de marzo de 2017.',
    }),
    ...in2017('2017-03-27'),
  },
  {
    id: 'muertos-2017',
    title: '159 muertos y 283\u00a0152 damnificados',
    text: 'Es la cuenta del INDECI para todo el Perú, de diciembre de 2016 a junio de 2017.',
    source: {
      label: 'INDECI y otros, Lecciones aprendidas de 2017, página 27',
      href: 'https://dylbw5db8047o.cloudfront.net/uploads/fortaleciendo_la_respuesta_ante_desastres_en_el_peru.pdf',
    },
    ...in2017('2017-06-28'),
  },
  {
    id: 'hoy',
    title: `Este año el mar ya está a ${formatDegrees(latestWeek.sst)} °C`,
    text: [
      `Es la semana del ${formatDayMonth(latestWeek.start)}. En esa semana de 1982 estaba a ${formatDegrees(sameWeek1982.value)} °C.`,
      warmestNote,
    ]
      .filter(Boolean)
      .join(' '),
    source: {
      label: 'NOAA, Climate Prediction Center',
      href: 'https://www.cpc.ncep.noaa.gov/data/indices/',
    },
    ...untilToday,
  },
  {
    id: 'rio-1983',
    title: `En enero de 1983 el río Tumbes llegó a ${flowOf(record)} m³/s`,
    text: `Es el caudal del ${formatDayMonth(record.date)}, el más alto del registro diario, que empieza en 1981. Hoy el umbral rojo del Senamhi es ${formatCount(RED_THRESHOLD)}.`,
    source: {
      label: 'Senamhi y CAMELS-PE, estación El Tigre',
      href: 'https://doi.org/10.5281/zenodo.21195425',
    },
    ...untilToday,
    focus: record.season,
    river: 'record',
  },
  {
    id: 'rio-hoy',
    title: `Este año el río pasó de ${formatCount(RED_THRESHOLD)} en noviembre`,
    text: `El ${formatDayMonth(firstRed.date)} el río marcó ${flowOf(firstRed)} m³/s, y el ${formatDayMonth(highestReading.date)}, ${flowOf(highestReading)}. En el registro diario, el día más temprano sobre ${formatCount(RED_THRESHOLD)} es el ${formatDay(earliestRedDate)}.`,
    source: { label: firstRed.card.outlet, href: firstRed.card.href },
    ...untilToday,
    river: 'now',
  },
  {
    id: 'verano',
    title: 'Y falta el verano',
    text: 'En Piura ya hay calles bajo el agua. Latina nombra Ignacio Merino y El Chilcal, las mismas urbanizaciones que se inundaron en 1998.',
    evidence: evidenceOf(clipCard('tv-latina-2026-diciembre'), {
      kind: 'clip',
      src: diciembre,
      poster: diciembrePoster,
      alt: 'Calle inundada de Piura en diciembre de 2026.',
    }),
    ...untilToday,
  },
]
