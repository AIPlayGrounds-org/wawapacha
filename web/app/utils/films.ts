import aprendemos from '~/assets/tv/aprendemos-2023.mp4'
import aprendemosPoster from '~/assets/tv/aprendemos-2023.jpg'
import brutal from '~/assets/tv/brutal-2017.mp4'
import brutalPoster from '~/assets/tv/brutal-2017.jpg'
import historia from '~/assets/tv/historia-1998.mp4'
import historiaPoster from '~/assets/tv/historia-1998.jpg'
import motobombas from '~/assets/tv/motobombas-1997.mp4'
import motobombasPoster from '~/assets/tv/motobombas-1997.jpg'
import pronostico from '~/assets/tv/pronostico-1983.mp4'
import pronosticoPoster from '~/assets/tv/pronostico-1983.jpg'
import type { ClipCard } from '~/data/claims'

export interface Film {
  readonly src: string
  readonly poster: string
}

/** The footage we hold, by the video and the second its clip card cites. */
const FILMS: Readonly<Record<string, Film>> = {
  '44kmFwnJUz0@378': { src: pronostico, poster: pronosticoPoster },
  'kE22pgRvCXo@320': { src: motobombas, poster: motobombasPoster },
  'wGb7Z4qDmEE@9': { src: historia, poster: historiaPoster },
  'IPblSP_dUTQ@42': { src: brutal, poster: brutalPoster },
  'bvdnUF8USL4@284': { src: aprendemos, poster: aprendemosPoster },
}

export const filmOf = ({ clip }: ClipCard): Film | undefined => FILMS[`${clip.video}@${clip.start}`]
