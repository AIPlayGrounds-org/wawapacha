import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ClipCard from '~/components/ClipCard.vue'
import { clipCard } from '~/data/claims'

describe('ClipCard', () => {
  it('sets the year, the lift and the chyron, and links the cited second', () => {
    const card = clipCard('tv-1983-film-devastador')
    const wrapper = mount(ClipCard, { props: { card } })

    expect(wrapper.get('.stamp').text()).toBe('1983')
    expect(wrapper.get('.lift').text()).toBe('«devastador»')
    expect(wrapper.get('.outlet').text()).toBe('Documental del Gobierno')
    expect(wrapper.get('.quote').text()).toBe(card.clip.quote)
    expect(wrapper.get('blockquote').attributes('cite')).toBe(card.href)
    expect(wrapper.get('a').attributes('href')).toBe(card.href)
    expect(wrapper.get('a').text()).toContain('Ver en YouTube, 7:05')
  })

  it('says the date once: in the stamp, or in the chyron over footage or with a day', () => {
    const stamped = mount(ClipCard, { props: { card: clipCard('tv-1983-film-devastador') } })
    expect(stamped.get('time').classes()).toContain('sr-only')

    const filmed = mount(ClipCard, { props: { card: clipCard('tv-1983-film-pronostico') } })
    expect(filmed.find('.stamp').exists()).toBe(false)
    expect(filmed.get('time').classes()).not.toContain('sr-only')
    expect(filmed.get('time').text()).toBe('1983')

    const day = mount(ClipCard, { props: { card: clipCard('tv-america-1998-03-12-historia') } })
    expect(day.get('time').classes()).not.toContain('sr-only')
    expect(day.get('time').text()).toBe('12 de marzo de 1998')
  })

  it('plays the footage we hold in place of the lifted words', () => {
    const card = clipCard('tv-america-1998-03-12-historia')
    const wrapper = mount(ClipCard, { props: { card } })
    expect(wrapper.get('video').attributes('src')).toContain('historia-1998')
    expect(wrapper.find('.lift').exists()).toBe(false)
    expect(wrapper.get('.quote').text()).toBe(card.clip.quote)
    expect(wrapper.get('figcaption a').attributes('href')).toBe(card.href)
  })

  it('keeps footage we do not hold on YouTube', async () => {
    const wrapper = mount(ClipCard, { props: { card: clipCard('tv-1983-film-devastador') } })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('iframe, video').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
