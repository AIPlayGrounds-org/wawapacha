import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TvWall from '~/components/TvWall.vue'
import { between, WALL_FOOTAGE, WALL_STOPS } from '~/utils/tvWall'

const props = { opening: { text: 'Inicio' }, closing: { text: 'Final' }, skipTo: '#home-title' }
/** Longer than the camera needs to reach a square and start its clip. */
const ARRIVE = 1500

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
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  reducedMotion = false
  observed = undefined
})

/** Mounts the wall in view, with a film whose clock the test sets. */
const wall = async () => {
  const wrapper = mount(TvWall, { props })
  const film = wrapper.get('.voice').element as HTMLVideoElement
  const mosaic = wrapper.get('video.wall').element as HTMLVideoElement
  let time = 0
  Object.defineProperties(film, {
    currentTime: { get: () => time, set: (value: number) => (time = value) },
    paused: { get: () => !playing.has(film) },
    readyState: { value: 4 },
    seeking: { value: false },
  })
  Object.defineProperty(mosaic, 'paused', { get: () => !playing.has(mosaic) })
  await vi.advanceTimersByTimeAsync(20)
  observed?.([{ isIntersecting: true }])
  await vi.advanceTimersByTimeAsync(20)
  const press = async (name: string) => {
    const button = wrapper
      .findAll('button')
      .find((item) => (item.attributes('aria-label') ?? item.text()).startsWith(name))!
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(ARRIVE)
  }
  return {
    wrapper,
    film,
    press,
    line: () => wrapper.get('.line').text(),
    seek: async (to: number) => {
      time = to
      await vi.advanceTimersByTimeAsync(40)
    },
  }
}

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

  it('leaves one square, pulls back and lands on the next', () => {
    expect(between(near, far, 0)).toEqual(near)
    expect(between(near, far, 0.5).zoom).toBeLessThan(3)
    expect(between(near, far, 1)).toMatchObject({ x: far.x, y: far.y })
    expect(between(near, far, 1).zoom).toBeCloseTo(far.zoom)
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

  it('plays every clip in turn, muted and with no press, and ends on the whole wall', async () => {
    const { wrapper, film, line, seek } = await wall()
    expect(line()).toBe('Inicio')
    expect(playing.has(film)).toBe(false)

    await vi.advanceTimersByTimeAsync(4500)
    for (const stop of WALL_STOPS) {
      await vi.advanceTimersByTimeAsync(ARRIVE)
      expect(playing.has(film)).toBe(true)
      expect(wrapper.get('.voice').classes()).toContain('is-on')
      expect(line()).toBe(stop.lines[0]![1])
      expect(wrapper.get('.credit').text()).toContain(stop.source)
      const [start, text] = stop.lines.at(-1)!
      await seek(stop.from + start + 0.1)
      expect(line()).toBe(text)
      await seek(stop.to)
    }
    await vi.advanceTimersByTimeAsync(ARRIVE)
    expect(line()).toBe('Final')
    expect(playing.size).toBe(0)
  })

  it('goes to the clip whose year is pressed, and one either way from there', async () => {
    const { line, press } = await wall()
    await press('2017')
    // The segments carry their full credit, so the year finds the one clip of 2017.
    expect(line()).toBe(WALL_STOPS[5]!.lines[0]![1])
    await press('Anterior')
    expect(line()).toBe(WALL_STOPS[4]!.lines[0]![1])
    await press('Siguiente')
    await press('Siguiente')
    expect(line()).toBe(WALL_STOPS[6]!.lines[0]![1])
  })

  it('starts the first clip with its voice when the opening is asked for sound', async () => {
    const { film, line, press, seek } = await wall()
    const [first, next] = WALL_STOPS
    await press('Ver con sonido')
    expect(film.muted).toBe(false)
    expect(line()).toBe(first!.lines[0]![1])

    await seek(first!.to)
    await vi.advanceTimersByTimeAsync(ARRIVE)
    expect(line()).toBe(next!.lines[0]![1])
    expect(film.muted).toBe(false)
  })

  it('says the clip from its first word when the sound comes on halfway', async () => {
    const { film, press, seek } = await wall()
    const stop = WALL_STOPS[5]!
    await press('2017')
    await seek(stop.from + 6)
    await press('Activar sonido')
    expect(film.muted).toBe(false)
    expect(film.currentTime).toBeCloseTo(stop.from, 1)
  })

  it('holds everything while paused, and goes on from there', async () => {
    const { film, line, press, seek } = await wall()
    await press('Siguiente')
    await seek(6)
    await press('Pausar')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(playing.size).toBe(0)
    expect(line()).toBe(WALL_STOPS[0]!.lines[1]![1])

    await press('Reproducir')
    expect(playing.has(film)).toBe(true)
    expect(film.currentTime).toBe(6)
  })

  it('never shows one channel under the credit of another', async () => {
    const { wrapper, film, line, press, seek } = await wall()
    await press('2017')
    await seek(2)
    expect(wrapper.get('.voice').classes()).not.toContain('is-on')
    expect(playing.has(film)).toBe(false)

    // The words go on for as long as the clip would, so the video still reaches the next one.
    await vi.advanceTimersByTimeAsync(14_000)
    expect(line()).not.toBe(WALL_STOPS[5]!.lines[0]![1])
  })

  it('stops once the wall is out of view', async () => {
    const { film, press } = await wall()
    await press('Siguiente')
    expect(playing.has(film)).toBe(true)
    observed?.([{ isIntersecting: false }])
    await vi.advanceTimersByTimeAsync(1000)
    expect(playing.size).toBe(0)
  })

  it('waits for a press when the reader asked for less motion', async () => {
    reducedMotion = true
    const { film, line, press } = await wall()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(playing.size).toBe(0)
    expect(line()).toBe('Inicio')

    await press('Siguiente')
    expect(playing.has(film)).toBe(true)
  })
})
