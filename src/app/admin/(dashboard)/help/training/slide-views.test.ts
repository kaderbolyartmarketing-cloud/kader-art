import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DECKS } from '@/lib/training/registry'
import { SlideOutline, SlideView } from './slide-views'

describe('slide views', () => {
  it('renders every slide of every deck without throwing', () => {
    for (const deck of DECKS) {
      for (const slide of deck.slides) {
        const html = renderToStaticMarkup(
          createElement(SlideView, {
            slide,
            deckTitle: deck.title,
            nextDeck: { id: 'site-tour', title: 'Site tour' },
          })
        )
        expect(html, `${deck.id}/${slide.id}`).toContain(slide.title)
      }
    }
  })

  it('renders a text outline for every slide', () => {
    for (const deck of DECKS) {
      for (const slide of deck.slides) {
        const html = renderToStaticMarkup(createElement(SlideOutline, { slide }))
        expect(html.length, `${deck.id}/${slide.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('shows a labelled placeholder for screenshots that are not captured yet', () => {
    const shot = DECKS.flatMap((d) => d.slides).find((s) => s.layout === 'shot')!
    const html = renderToStaticMarkup(
      createElement(SlideView, { slide: shot, deckTitle: 'x', nextDeck: null })
    )
    expect(html).toContain('Screenshot coming soon')
    expect(html).not.toContain('<img')
  })
})
