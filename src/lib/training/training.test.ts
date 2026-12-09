import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { canViewDeck, DECKS, getDeck, listDecksFor } from './registry'
import { SLIDE_LAYOUTS, type ShotSlide } from './types'

const allSlides = DECKS.flatMap((deck) => deck.slides.map((slide) => ({ deck, slide })))

describe('training decks', () => {
  it('has unique, URL-safe deck ids', () => {
    const ids = DECKS.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('has unique slide ids within each deck', () => {
    for (const deck of DECKS) {
      const ids = deck.slides.map((s) => s.id)
      expect(new Set(ids).size, deck.id).toBe(ids.length)
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('opens each deck with a title slide and closes it with a recap', () => {
    for (const deck of DECKS) {
      expect(deck.slides[0].layout, deck.id).toBe('title')
      expect(deck.slides[deck.slides.length - 1].layout, deck.id).toBe('recap')
      expect(deck.minutes).toBeGreaterThan(0)
    }
  })

  it('only uses known layouts and has content on every slide', () => {
    for (const { deck, slide } of allSlides) {
      const where = `${deck.id}/${slide.id}`
      expect(SLIDE_LAYOUTS, where).toContain(slide.layout)
      expect(slide.title.trim(), where).not.toBe('')
      if (slide.layout === 'steps') expect(slide.steps.length, where).toBeGreaterThan(0)
      if (slide.layout === 'flow') expect(slide.nodes.length, where).toBeGreaterThan(1)
      if (slide.layout === 'recap') expect(slide.points.length, where).toBeGreaterThan(0)
    }
  })

  it('keeps screenshot highlights inside the image', () => {
    const shots = allSlides.filter((e): e is { deck: (typeof DECKS)[number]; slide: ShotSlide } => e.slide.layout === 'shot')
    for (const { deck, slide } of shots) {
      for (const box of slide.highlights) {
        const where = `${deck.id}/${slide.id}`
        expect(box.x, where).toBeGreaterThanOrEqual(0)
        expect(box.y, where).toBeGreaterThanOrEqual(0)
        expect(box.w, where).toBeGreaterThan(0)
        expect(box.h, where).toBeGreaterThan(0)
        expect(box.x + box.w, where).toBeLessThanOrEqual(100)
        expect(box.y + box.h, where).toBeLessThanOrEqual(100)
      }
    }
  })

  it('references screenshots that exist unless they are marked pending', () => {
    const shots = allSlides.filter((e): e is { deck: (typeof DECKS)[number]; slide: ShotSlide } => e.slide.layout === 'shot')
    for (const { deck, slide } of shots) {
      const where = `${deck.id}/${slide.id}`
      expect(slide.image.src, where).toMatch(/^\/training\/.+\.(png|jpe?g|webp)$/)
      expect(slide.image.alt.trim(), where).not.toBe('')
      if (!slide.image.pending) {
        expect(existsSync(path.join(process.cwd(), 'public', slide.image.src)), where).toBe(true)
      }
    }
  })

  it('points recap suggestions at real decks the viewer could open', () => {
    for (const { deck, slide } of allSlides) {
      if (slide.layout !== 'recap' || !slide.nextDeckId) continue
      const next = getDeck(slide.nextDeckId)
      expect(next, `${deck.id} -> ${slide.nextDeckId}`).toBeDefined()
      expect(next!.id).not.toBe(deck.id)
      // A team deck must not advertise a super-admin deck.
      if (deck.audience === 'team') expect(next!.audience).toBe('team')
    }
  })
})

describe('deck access', () => {
  it('hides super-admin decks from team members', () => {
    const teamIds = listDecksFor(false).map((d) => d.id)
    expect(teamIds.length).toBeGreaterThan(0)
    for (const deck of DECKS) {
      expect(canViewDeck(deck, false)).toBe(deck.audience === 'team')
      expect(canViewDeck(deck, true)).toBe(true)
      expect(teamIds.includes(deck.id)).toBe(deck.audience === 'team')
    }
    expect(listDecksFor(true)).toHaveLength(DECKS.length)
  })

  it('finds decks by id', () => {
    expect(getDeck('add-product')?.title).toBeTruthy()
    expect(getDeck('missing')).toBeUndefined()
  })
})
