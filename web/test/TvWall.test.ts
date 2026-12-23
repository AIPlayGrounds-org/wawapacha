import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TvWall from '~/components/TvWall.vue'
import { WALL_FOOTAGE, WALL_STOPS } from '~/utils/tvWall'

const props = { opening: { text: 'Inicio' }, closing: { text: 'Final' }, skipTo: '#home-title' }
const SCREEN = 800

let observed: ((entries: { isIntersecting: boolean }[]) => void) | undefined
let reducedMotion = false
let playing: Set<HTMLMediaElement>

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers()
  playing = new Set()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof observed) {
        observed = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: query.includes('reduced-motion') && reducedMotion,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  )
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    playing.add(this)
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    playing.delete(this)
  })
  vi.spyOn(window, 'scrollTo').mockImplementation(((_x: number, y: number) => {
    scrollPage(y)
  }) as typeof window.scrollTo)
  Object.defineProperty(window, 'innerHeight', { value: SCREEN, configurable: true })
  scrollPage(0)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  reducedMotion = false
  observed = undefined
})

function scrollPage(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}

/** Mounts the wall in view, with a film whose clock the test sets. */
const wall = async () => {
  const wrapper = mount(TvWall, { props })
  const film = wrapper.get('.voice').element as HTMLVideoElement
  let time = 0
  Object.defineProperties(film, {
    currentTime: { get: () => time, set: (value: number) => (time = value) },
    paused: { get: () => !playing.has(film) },
    readyState: { value: 4 },
    seeking: { value: false },
  })
  vi.spyOn(wrapper.get('.tour').element, 'getBoundingClientRect').mockImplementation(
    () => ({ top: -window.scrollY }) as DOMRect,
  )
  await vi.advanceTimersByTimeAsync(20)
  observed?.([{ isIntersecting: true }])
  await vi.advanceTimersByTimeAsync(20)
  return {
    wrapper,
    film,
    seek: async (to: number) => {
      time = to
      await vi.advanceTimersByTimeAsync(40)
    },
  }
}
const button = (wrapper: Awaited<ReturnType<typeof wall>>['wrapper'], name: string) =>
  wrapper.findAll('button').find((item) => item.text() === name)!

const words = (text: string) => text.toLowerCase().replace(/[.,]/gu, '')

describe('wall stops', () => {
  it('writes only words its cited source carries', () => {
    for (const stop of WALL_STOPS) {
      const spoken = stop.lines.map(([, text]) => text).join(' ')
      expect(words(stop.card.clip.quote)).toContain(words(spoken))
    }
  })

  it('credits every video a stop plays from', () => {
    const videos = WALL_FOOTAGE.flatMap((item) => item.videos)
    for (const { card } of WALL_STOPS) {
      expect(videos).toContain(new URL(card.href).searchParams.get('v'))
    }
  })
})

describe('TvWall', () => {
  it('gives every quote, credit and link in the server HTML', async () => {
    const html = await renderToString(createSSRApp(TvWall, props))
    expect(html).toMatch(/<details[^>]* open/u)
    expect(html).not.toContain('<button')
    for (const { card, source } of WALL_STOPS) {
      expect(html).toContain(card.href.replace('&', '&amp;'))
      expect(html).toContain(source)
    }
  })

  it('moves on by itself, one clip after another, with the page scroll behind it', async () => {
    const { wrapper, film, seek } = await wall()
    expect(wrapper.get('.line').text()).toBe('Inicio')

    await vi.advanceTimersByTimeAsync(6000)
    expect(window.scrollY).toBe(SCREEN)
    expect(wrapper.get('.credit').text()).toContain('Documental del Gobierno')

    await vi.advanceTimersByTimeAsync(1100)
    expect(playing.has(film)).toBe(true)
    expect(wrapper.get('.voice').classes()).toContain('is-on')
    await seek(6)
    expect(wrapper.get('.line').text()).toBe(WALL_STOPS[0]!.lines[1]![1])

    await seek(WALL_STOPS[0]!.to)
    expect(window.scrollY).toBe(SCREEN * 2)
    expect(wrapper.get('.credit').text()).toContain('Belaunde')
  })

  it('follows the reader, and plays that clip twice before it moves on', async () => {
    const { wrapper, seek } = await wall()
    const latina = WALL_STOPS[3]!
    scrollPage(SCREEN * 4)
    await vi.advanceTimersByTimeAsync(1100)
    expect(wrapper.get('.credit').text()).toContain('Latina Noticias')

    await seek(latina.to)
    expect(wrapper.get('.credit').text()).toContain('Latina Noticias')
    await seek(latina.to)
    expect(wrapper.get('.credit').text()).toContain('América Noticias')
  })

  it('never shows one channel under the credit of another', async () => {
    const { wrapper, film, seek } = await wall()
    scrollPage(SCREEN * 4)
    await vi.advanceTimersByTimeAsync(1100)
    await seek(2)
    expect(wrapper.get('.voice').classes()).not.toContain('is-on')
    expect(playing.has(film)).toBe(false)
  })

  it('leaves the page alone once the wall is out of view', async () => {
    const { film } = await wall()
    await vi.advanceTimersByTimeAsync(7100)
    expect(playing.has(film)).toBe(true)
    observed?.([{ isIntersecting: false }])
    expect(playing.size).toBe(0)
    scrollPage(SCREEN * 14)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(window.scrollY).toBe(SCREEN * 14)
  })

  it('waits for a press when the reader asked for less motion', async () => {
    reducedMotion = true
    const { wrapper, film } = await wall()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(window.scrollY).toBe(0)
    expect(playing.size).toBe(0)

    await button(wrapper, 'Reproducir').trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    expect(window.scrollY).toBe(SCREEN)
    expect(playing.has(film)).toBe(true)
  })

  it('starts the clip again, with its voice, when the reader turns the sound on', async () => {
    const { wrapper, film, seek } = await wall()
    await vi.advanceTimersByTimeAsync(7100)
    await seek(7)
    await button(wrapper, 'Activar sonido').trigger('click')
    expect(film.muted).toBe(false)
    expect(film.currentTime).toBeLessThan(0.1)
    expect(button(wrapper, 'Quitar sonido').exists()).toBe(true)
  })
})
