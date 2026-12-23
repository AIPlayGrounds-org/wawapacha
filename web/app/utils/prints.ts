import campo from '~/assets/prints/ciudad-y-campo-1925.webp'
import campoLesson from '~/assets/prints/ciudad-y-campo-1925-leccion.webp'
import comercio20170316 from '~/assets/prints/el-comercio-2017-03-16.webp'
import comercio20170326 from '~/assets/prints/el-comercio-2017-03-26.webp'
import comercio20230311 from '~/assets/prints/el-comercio-2023-03-11.webp'
import comercio20261215 from '~/assets/prints/el-comercio-2026-12-15.webp'
import tiempo1983 from '~/assets/prints/el-tiempo-1983.webp'
import { claim, paperCard, type PaperCard } from '~/data/claims'
import { messages } from '~/messages'

/** A page as it was printed: its image, the claim that reads it and the card that dates it. */
export interface Print {
  readonly card: PaperCard
  readonly text: string
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

const { alt } = messages.printPage

export const PRINTS = {
  corriente1925: {
    card: paperCard('ciudadycampo-1925-corriente'),
    text: claim('ciudadycampo-1925-corriente'),
    src: campo,
    width: 1000,
    height: 1498,
    alt: alt.corriente1925,
  },
  desbordes1983: {
    card: paperCard('eltiempo-1983-02-06-desbordes'),
    text: claim('eltiempo-1983-02-06-desbordes'),
    src: tiempo1983,
    width: 900,
    height: 1327,
    alt: alt.desbordes1983,
  },
  desborda2017: {
    card: paperCard('elcomercio-2017-03-16-desborda'),
    text: claim('elcomercio-2017-03-16-desborda'),
    src: comercio20170316,
    width: 750,
    height: 1173,
    alt: alt.desborda2017,
  },
  factura2017: {
    card: paperCard('elcomercio-2017-03-26-factura'),
    text: claim('elcomercio-2017-03-26-factura'),
    src: comercio20170326,
    width: 750,
    height: 1387,
    alt: alt.factura2017,
  },
  emergencia2023: {
    card: paperCard('elcomercio-2023-03-11-emergencia'),
    text: claim('elcomercio-2023-03-11-emergencia'),
    src: comercio20230311,
    width: 750,
    height: 1127,
    alt: alt.emergencia2023,
  },
  lima2026: {
    card: paperCard('elcomercio-2026-12-15-lima'),
    text: claim('elcomercio-2026-12-15-lima'),
    src: comercio20261215,
    width: 750,
    height: 1056,
    alt: alt.lima2026,
  },
  leccion1925: {
    card: paperCard('ciudadycampo-1925-leccion'),
    text: claim('ciudadycampo-1925-leccion'),
    src: campoLesson,
    width: 773,
    height: 753,
    alt: alt.leccion1925,
  },
} as const satisfies Record<string, Print>
