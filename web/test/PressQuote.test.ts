import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PressQuote from '~/components/PressQuote.vue'
import { paperCard } from '~/data/claims'

describe('PressQuote', () => {
  it('prints the outlet, the day, the lifted phrase and a link to the source', () => {
    const card = paperCard('panamericana-2026-09-16-devastador')
    const wrapper = mount(PressQuote, { props: { card } })

    expect(wrapper.get('.outlet').text()).toBe('Panamericana')
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-09-16')
    expect(wrapper.get('time').text()).toBe('16 de septiembre de 2026')
    expect(wrapper.get('blockquote').attributes('cite')).toBe(card.href)
    expect(wrapper.get('blockquote').text()).toBe('«más devastador que el de 1997»')
    expect(wrapper.get('a').attributes('href')).toBe(card.href)
    expect(wrapper.get('a').text()).toContain('Leer en Panamericana')
  })

  it('dates a document published by month with its month', () => {
    const wrapper = mount(PressQuote, { props: { card: paperCard('apoyo-2026-trajectory') } })
    expect(wrapper.get('time').text()).toBe('julio de 2026')
  })

  it('starts in place, so the server HTML shows the quote', () => {
    const wrapper = mount(PressQuote, { props: { card: paperCard('elcomercio-1925-alisio') } })
    expect(wrapper.classes()).toContain('is-placed')
  })
})
