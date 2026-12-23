import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ScaleBars from '~/components/ScaleBars.vue'
import UnitGrid from '~/components/UnitGrid.vue'
import { messages } from '~/messages'
import { formatCount, runs } from '~/utils/units'

const historia = messages.story.historia

describe('formatCount', () => {
  it('groups thousands with a no-break space, as Spanish print does for four digits too', () => {
    expect(formatCount(60)).toBe('60')
    expect(formatCount(512)).toBe('512')
    expect(formatCount(2400)).toBe('2\u00a0400')
    expect(formatCount(4424)).toBe('4\u00a0424')
    expect(formatCount(1234567)).toBe('1\u00a0234\u00a0567')
  })
})

describe('runs', () => {
  it('covers nothing for an empty range', () => {
    expect(runs(5, 5, 10)).toEqual([])
  })

  it('covers a range inside one row with one rect', () => {
    expect(runs(2, 7, 10)).toEqual([{ x: 2, y: 0, width: 5, height: 1 }])
  })

  it('splits a range into a head row, the full rows and a tail row', () => {
    expect(runs(7, 35, 10)).toEqual([
      { x: 7, y: 0, width: 3, height: 1 },
      { x: 0, y: 1, width: 10, height: 2 },
      { x: 0, y: 3, width: 5, height: 1 },
    ])
  })

  it('leaves out the head and tail when the range starts and ends on a row edge', () => {
    expect(runs(10, 30, 10)).toEqual([{ x: 0, y: 1, width: 10, height: 2 }])
  })

  it('covers each unit once', () => {
    const area = runs(13, 512, 40).reduce((sum, run) => sum + run.width * run.height, 0)
    expect(area).toBe(512 - 13)
  })
})

describe('history units', () => {
  it('draws only numbers its claims state', () => {
    const rain = historia.rain1983.texts.join(' ')
    for (const bar of historia.rain1983.bars) expect(rain).toContain(formatCount(bar.value))
    for (const row of historia.dead1983.rows) expect(row.text).toContain(formatCount(row.count))
    const river = historia.river.texts.join(' ')
    for (const bar of historia.river.bars) expect(river).toContain(formatCount(bar.value))
    expect(river).toContain(formatCount(historia.river.line.value))
  })
})

describe('UnitGrid', () => {
  it('labels each row with its count and fills one unit per person', () => {
    const wrapper = mount(UnitGrid, {
      props: { shape: 'dot', rows: historia.dead1983.rows, unit: historia.dead1983.unit },
    })
    const rows = wrapper.findAll('.row')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.get('.label strong').text()).toBe('512')
    expect(rows[1]!.classes()).toContain('is-muted')
    const area = rows[0]!
      .findAll('rect[fill^="url"]')
      .reduce(
        (sum, rect) => sum + Number(rect.attributes('width')) * Number(rect.attributes('height')),
        0,
      )
    expect(area / 100).toBe(512)
  })

  it('counts the empty units of a row out of a total', () => {
    const wrapper = mount(UnitGrid, {
      props: {
        shape: 'square',
        unit: 'Cada cuadro, una obra.',
        rows: [{ id: 'obras', count: 73, total: 100, label: 'sin terminar', rest: 'terminadas' }],
      },
    })
    expect(wrapper.get('.label--rest').text()).toBe('27 terminadas')
  })
})

describe('ScaleBars', () => {
  it('sizes every bar on one scale and marks the line', () => {
    const wrapper = mount(ScaleBars, {
      props: { bars: historia.river.bars, unit: historia.river.unit, lines: [historia.river.line] },
    })
    const fills = wrapper.findAll('.fill').map((fill) => fill.attributes('style'))
    expect(fills).toEqual(['width: 72.33%;', 'width: 100.00%;'])
    expect(wrapper.get('.line-label').classes()).toContain('is-end')
    expect(wrapper.get('.bar strong').text()).toBe('3\u00a0200 m³/s')
  })

  it('stacks several levels highest first and draws each at its value', () => {
    const wrapper = mount(ScaleBars, {
      props: {
        bars: [{ id: 'peak', label: 'pico', value: 1000 }],
        unit: 'u',
        lines: [
          { value: 200, label: 'bajo' },
          { value: 800, label: 'alto' },
        ],
        format: (value: number) => `#${value}`,
      },
    })
    const labels = wrapper.findAll('.line-label')
    expect(labels.map((label) => label.text())).toEqual(['#800 u alto', '#200 u bajo'])
    expect(labels.map((label) => label.classes('is-end'))).toEqual([true, false])
    const levels = wrapper.findAll('.level').map((level) => level.attributes('style'))
    expect(levels).toHaveLength(2)
    expect(levels[0]).toContain('80.00%')
    expect(levels[1]).toContain('20.00%')
  })
})
