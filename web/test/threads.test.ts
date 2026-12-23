import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ClipCard from '~/components/ClipCard.vue'
import DrainColumn from '~/components/DrainColumn.vue'
import ThreadMark from '~/components/ThreadMark.vue'
import { clipCard } from '~/data/claims'
import { CLIPS, DRAIN_COLUMN } from '~/utils/clips'
import { marked, THREADS, type ThreadId } from '~/utils/threads'

const marksOf = (cards: readonly { thread?: ThreadId }[]) =>
  cards.flatMap((card) => (card.thread ? [card.thread] : []))

describe('ThreadMark', () => {
  it('names the thread and tells a screen reader it is a thread', () => {
    const wrapper = mount(ThreadMark, { props: { thread: 'dren' } })
    expect(wrapper.text()).toBe('Hilo: El dren que no llega')
    expect(wrapper.get('.sr-only').text()).toBe('Hilo:')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('path').attributes('d')).toBe(THREADS.dren.glyph)
  })
})

describe('ClipCard thread', () => {
  it('shows the mark only on a marked card', () => {
    const card = clipCard('tv-1983-film-pronostico')
    expect(mount(ClipCard, { props: { card } }).find('.thread-mark').exists()).toBe(false)
    const mark = mount(ClipCard, { props: { card: marked(card, 'otraVez') } })
    expect(mark.get('.thread-mark').text()).toContain('«Otra vez»')
  })
})

describe('the page clips', () => {
  it('open every thread: the drain in its column, the others on a clip', () => {
    expect(new Set([...marksOf(Object.values(CLIPS)), 'dren'])).toEqual(
      new Set(Object.keys(THREADS)),
    )
    expect(mount(DrainColumn, { props: { rows: DRAIN_COLUMN } }).html()).toContain(
      THREADS.dren.glyph,
    )
  })

  it.each(Object.entries(CLIPS))('%s plays footage, with the lifted words in bold', (_, card) => {
    const wrapper = mount(ClipCard, { props: { card } })
    expect(wrapper.find('video').exists()).toBe(true)
    expect(wrapper.get('.quote b').text()).toBe(card.lift)
  })
})

describe('drain column', () => {
  it('takes words lifted from each drain card', () => {
    for (const row of DRAIN_COLUMN) {
      for (const part of row.words.split(' … ')) expect(row.lift).toContain(part)
    }
  })

  it('stacks its rows under a label that names the years', () => {
    const rows = DRAIN_COLUMN.slice(0, 3)
    const wrapper = mount(DrainColumn, { props: { rows } })
    expect(wrapper.get('ol').attributes('aria-label')).toBe('El dren que no llega, de 1983 a 2017')
    expect(wrapper.findAll('.year').map((year) => year.text())).toEqual(['1983', '1997', '2017'])
    expect(wrapper.get('.words').text()).toBe('«insuficientes»')
  })
})
