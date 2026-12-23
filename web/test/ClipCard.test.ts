import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ClipCard from '~/components/ClipCard.vue'
import { clipCard } from '~/data/claims'

describe('ClipCard', () => {
  it('plays the footage over its words, and links the cited second', () => {
    const card = clipCard('tv-america-1998-03-12-historia')
    const wrapper = mount(ClipCard, { props: { card } })

    expect(wrapper.get('video').attributes('src')).toContain('historia-1998')
    expect(wrapper.get('.outlet').text()).toBe(card.outlet)
    expect(wrapper.get('time').text()).toBe('12 de marzo de 1998')
    expect(wrapper.get('.quote').text()).toBe(card.clip.quote)
    expect(wrapper.get('blockquote').attributes('cite')).toBe(card.href)
    expect(wrapper.get('a').attributes('href')).toBe(card.href)
    expect(wrapper.get('a').text()).toContain('Ver en YouTube, 0:09')
  })

  it('refuses a clip whose footage the site does not hold', () => {
    const card = clipCard('tv-1983-film-devastador')
    expect(() => mount(ClipCard, { props: { card } })).toThrow('no footage')
  })
})
