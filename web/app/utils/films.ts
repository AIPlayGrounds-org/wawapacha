import aprendemos from '~/assets/tv/aprendemos-2023.mp4'
import aprendemosPoster from '~/assets/tv/aprendemos-2023.jpg'
import ciudad from '~/assets/tv/ciudad-1983.mp4'
import ciudadPoster from '~/assets/tv/ciudad-1983.jpg'
import combustible from '~/assets/tv/combustible-2017.mp4'
import combustiblePoster from '~/assets/tv/combustible-2017.jpg'
import estudio from '~/assets/tv/estudio-2026.mp4'
import estudioPoster from '~/assets/tv/estudio-2026.jpg'
import gobierno from '~/assets/tv/gobierno-2023.mp4'
import gobiernoPoster from '~/assets/tv/gobierno-2023.jpg'
import historia from '~/assets/tv/historia-1998.mp4'
import historiaPoster from '~/assets/tv/historia-1998.jpg'
import lluvias from '~/assets/tv/lluvias-2026.mp4'
import lluviasPoster from '~/assets/tv/lluvias-2026.jpg'
import lodo from '~/assets/tv/lodo-2017.mp4'
import lodoPoster from '~/assets/tv/lodo-2017.jpg'
import motobombas from '~/assets/tv/motobombas-1997.mp4'
import motobombasPoster from '~/assets/tv/motobombas-1997.jpg'
import pronostico from '~/assets/tv/pronostico-1983.mp4'
import pronosticoPoster from '~/assets/tv/pronostico-1983.jpg'
import quebro from '~/assets/tv/quebro-1998.mp4'
import quebroPoster from '~/assets/tv/quebro-1998.jpg'
import silbato from '~/assets/tv/silbato-2026.mp4'
import silbatoPoster from '~/assets/tv/silbato-2026.jpg'
import succion from '~/assets/tv/succion-2026.mp4'
import succionPoster from '~/assets/tv/succion-2026.jpg'
import type { ClipCard } from '~/data/claims'

export interface Film {
  readonly src: string
  readonly poster: string
}

/** The footage we hold, by the video and the second its clip card cites. */
const FILMS: Readonly<Record<string, Film>> = {
  '44kmFwnJUz0@378': { src: pronostico, poster: pronosticoPoster },
  'g0xIupGmbiY@69': { src: ciudad, poster: ciudadPoster },
  'kE22pgRvCXo@320': { src: motobombas, poster: motobombasPoster },
  'wGb7Z4qDmEE@9': { src: historia, poster: historiaPoster },
  '61VwqwFCox4@133': { src: quebro, poster: quebroPoster },
  'YFuK5GG1v7s@0': { src: lodo, poster: lodoPoster },
  'AvK4eKeKFmE@82': { src: combustible, poster: combustiblePoster },
  'ZfZV0AQNwXo@33': { src: gobierno, poster: gobiernoPoster },
  'bvdnUF8USL4@284': { src: aprendemos, poster: aprendemosPoster },
  'aMas4WoKwi8@267': { src: estudio, poster: estudioPoster },
  'SyyISD13Quc@6': { src: lluvias, poster: lluviasPoster },
  'vYMXUNxyWzQ@51': { src: succion, poster: succionPoster },
  '51cXMvxm9zU@176': { src: silbato, poster: silbatoPoster },
}

export const filmOf = ({ clip }: ClipCard): Film => {
  const key = `${clip.video}@${clip.start}`
  const film = FILMS[key]
  if (!film) throw new Error(`no footage for the clip ${key}`)
  return film
}
