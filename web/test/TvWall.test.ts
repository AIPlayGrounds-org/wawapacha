import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TvWall from '~/components/TvWall.vue'
import { between, WALL_FOOTAGE, WALL_STOPS } from '~/utils/tvWall'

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
  vi.spyOn(window, 'scrollTo')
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

describe('between', () => {
  const whole = { x: 500, y: 300, zoom: 1 }
  const near = { x: 100, y: 50, zoom: 9 }
  const far = { x: 900, y: 550, zoom: 9 }

  it('rests on each stop and pulls back on the way to the next', () => {
    expect(between(near, far, 0.2)).toEqual(near)
    expect(between(near, far, 0.8)).toMatchObject({ x: far.x, y: far.y })
    expect(between(near, far, 0.8).zoom).toBeCloseTo(far.zoom)
    expect(between(near, far, 0.5).zoom).toBeLessThan(3)
  })

  it('zooms into a square around one fixed point of the wall', () => {
    expect(between(whole, near, 0)).toEqual(whole)
    const middle = between(whole, near, 0.5)
    // Every pose draws the fixed point at the same place on the screen.
    const point = (near.x * near.zoom - whole.x) / (near.zoom - 1)
    const drawn = (pose: typeof whole) => (point - pose.x) * pose.zoom
    expect(drawn(middle)).toBeCloseTo(drawn(whole))
    expect(drawn(near)).toBeCloseTo(drawn(whole))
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

  it('plays every square in turn on the opening, and never scrolls the page', async () => {
    const { wrapper, film, seek } = await wall()
    expect(wrapper.get('.line').text()).toContain('Inicio')
    expect(playing.has(film)).toBe(false)

    await vi.advanceTimersByTimeAsync(2600)
    for (const stop of WALL_STOPS) {
      await vi.advanceTimersByTimeAsync(40)
      expect(playing.has(film)).toBe(true)
      expect(wrapper.get('.line').text()).toContain('Inicio')
      expect(wrapper.get('.said').text()).toContain(stop.lines[0]![1])
      expect(wrapper.get('.credit').text()).toContain(stop.source)
      await seek(stop.to)
    }
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('follows the reader, and repeats the clip in place for as long as they stay', async () => {
    const { wrapper, film, seek } = await wall()
    const latina = WALL_STOPS[3]!
    scrollPage(SCREEN * 4)
    await vi.advanceTimersByTimeAsync(1100)
    expect(wrapper.get('.voice').classes()).toContain('is-on')
    await seek(latina.from + 3)
    expect(wrapper.get('.line').text()).toBe(latina.lines[1]![1])

    await seek(latina.to)
    expect(film.currentTime).toBeCloseTo(latina.from, 1)
    expect(wrapper.get('.credit').text()).toContain('Latina Noticias')
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('holds the clip while the camera travels', async () => {
    const { film } = await wall()
    scrollPage(SCREEN * 4)
    await vi.advanceTimersByTimeAsync(1100)
    expect(playing.has(film)).toBe(true)
    scrollPage(SCREEN * 4.45)
    await vi.advanceTimersByTimeAsync(600)
    expect(playing.has(film)).toBe(false)
  })

  it('never shows one channel under the credit of another', async () => {
    const { wrapper, film, seek } = await wall()
    scrollPage(SCREEN * 4)
    await vi.advanceTimersByTimeAsync(1100)
    await seek(2)
    expect(wrapper.get('.voice').classes()).not.toContain('is-on')
    expect(playing.has(film)).toBe(false)
  })

  it('stops once the wall is out of view', async () => {
    const { film } = await wall()
    await vi.advanceTimersByTimeAsync(3000)
    expect(playing.has(film)).toBe(true)
    observed?.([{ isIntersecting: false }])
    await vi.advanceTimersByTimeAsync(1000)
    expect(playing.size).toBe(0)
  })

  it('waits for a press when the reader asked for less motion', async () => {
    reducedMotion = true
    const { wrapper, film } = await wall()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(playing.size).toBe(0)

    await button(wrapper, 'Reproducir').trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    expect(playing.has(film)).toBe(true)
  })

  it('starts the clip again, with its voice, and plays it once', async () => {
    const { wrapper, film, seek } = await wall()
    const [first] = WALL_STOPS
    scrollPage(SCREEN)
    await vi.advanceTimersByTimeAsync(1100)
    await seek(7)
    await button(wrapper, 'Activar sonido').trigger('click')
    expect(film.muted).toBe(false)
    expect(film.currentTime).toBeLessThan(0.1)

    await seek(first!.to)
    expect(playing.has(film)).toBe(false)
    await button(wrapper, 'Ver otra vez').trigger('click')
    await vi.advanceTimersByTimeAsync(40)
    expect(film.currentTime).toBeLessThan(0.1)
    expect(playing.has(film)).toBe(true)
  })
})
