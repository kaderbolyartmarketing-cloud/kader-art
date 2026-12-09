'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import type { Deck } from '@/lib/training/types'
import { SlideOutline, SlideView, type NextDeckLink } from './slide-views'

const SWIPE_MIN_PX = 50

/** `#3` means the third slide. Anything else falls back to the first. */
function indexFromHash(hash: string, count: number): number {
  const n = Number.parseInt(hash.replace(/^#/, ''), 10)
  if (!Number.isFinite(n)) return 0
  return Math.min(Math.max(n - 1, 0), count - 1)
}

/** Keys that should keep their normal meaning when a control has focus. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(target.closest('button, a, input, textarea, select, [contenteditable="true"]'))
}

export function SlideDeckPlayer({
  deck,
  nextDeck,
}: {
  deck: Deck
  nextDeck: NextDeckLink | null
}) {
  const count = deck.slides.length
  const reduceMotion = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  // Direction travels with the index so the transition always matches the latest move.
  const [{ index, direction }, setPage] = useState({ index: 0, direction: 1 })
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)

  const goTo = useCallback(
    (next: number) => {
      const target = Math.min(Math.max(next, 0), count - 1)
      setPage((page) =>
        target === page.index ? page : { index: target, direction: target > page.index ? 1 : -1 }
      )
    },
    [count]
  )
  const step = useCallback(
    (delta: number) => {
      setPage((page) => {
        const target = Math.min(Math.max(page.index + delta, 0), count - 1)
        return target === page.index ? page : { index: target, direction: delta > 0 ? 1 : -1 }
      })
    },
    [count]
  )

  // Restore the slide from the URL on load and when the hash changes (back button, shared link).
  useEffect(() => {
    const sync = () => goTo(indexFromHash(window.location.hash, count))
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [count, goTo])

  // Keep the URL in step with the visible slide without adding history entries.
  useEffect(() => {
    const hash = `#${index + 1}`
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
    }
  }, [index])

  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled))
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await rootRef.current?.requestFullscreen()
    } catch {
      // Some browsers refuse (for example inside an iframe). The deck still works windowed.
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const interactive = isInteractiveTarget(event.target)

      switch (event.key) {
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault()
          step(1)
          break
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault()
          step(-1)
          break
        case ' ':
          // Space activates a focused button, so only treat it as "next" elsewhere.
          if (interactive) return
          event.preventDefault()
          step(event.shiftKey ? -1 : 1)
          break
        case 'Home':
          event.preventDefault()
          goTo(0)
          break
        case 'End':
          event.preventDefault()
          goTo(count - 1)
          break
        case 'f':
        case 'F':
          if (interactive) return
          void toggleFullscreen()
          break
        case 'o':
        case 'O':
          if (interactive) return
          setOutlineOpen((open) => !open)
          break
        case 'Escape':
          setOutlineOpen(false)
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [count, goTo, step, toggleFullscreen])

  const onTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }
  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    // Ignore mostly-vertical gestures so scrolling a long slide never changes it.
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return
    step(dx < 0 ? 1 : -1)
  }

  const slide = deck.slides[index]
  const progress = count > 1 ? (index / (count - 1)) * 100 : 100
  const offset = reduceMotion ? 0 : 28 * direction

  return (
    <div
      ref={rootRef}
      className={`admin-training-player${isFullscreen ? ' is-fullscreen' : ''}`}
    >
      <header className="admin-training-bar">
        <Link href="/admin/help/training" className="admin-training-back">
          <ArrowLeft aria-hidden />
          <span>All decks</span>
        </Link>
        <p className="admin-training-bar-title">{deck.title}</p>
        <div className="admin-training-bar-actions">
          <span className="admin-training-counter" aria-hidden>
            {index + 1} / {count}
          </span>
          <button
            type="button"
            className="admin-training-icon-button"
            aria-pressed={outlineOpen}
            aria-label="Show text outline (O)"
            title="Text outline (O)"
            onClick={() => setOutlineOpen((open) => !open)}
          >
            <ListOrdered aria-hidden />
          </button>
          {canFullscreen && (
            <button
              type="button"
              className="admin-training-icon-button"
              aria-label={isFullscreen ? 'Exit full screen (F)' : 'Full screen (F)'}
              title={isFullscreen ? 'Exit full screen (F)' : 'Full screen (F)'}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
            </button>
          )}
        </div>
      </header>

      <div
        className="admin-training-progress"
        role="progressbar"
        aria-label="Deck progress"
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={index + 1}
      >
        <span style={{ width: `${progress}%` }} />
      </div>

      {/* Always in the DOM so printing the page prints the text version. */}
      <div className="admin-training-outline" aria-label="Text outline of this deck" hidden={!outlineOpen}>
        <ol>
          {deck.slides.map((s, i) => (
            <li key={s.id} className={i === index ? 'is-current' : undefined}>
              <button
                type="button"
                onClick={() => {
                  goTo(i)
                  setOutlineOpen(false)
                }}
              >
                {s.title}
              </button>
              <SlideOutline slide={s} />
            </li>
          ))}
        </ol>
      </div>

      <p className="admin-training-sr-only" role="status" aria-live="polite">
        {`Slide ${index + 1} of ${count}: ${slide.title}`}
      </p>

      <div
        className="admin-training-stage"
        role="group"
        aria-roledescription="slide"
        aria-label={`Slide ${index + 1} of ${count}: ${slide.title}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            className="admin-training-stage-inner"
            initial={{ opacity: 0, x: offset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -offset }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            <SlideView slide={slide} deckTitle={deck.title} nextDeck={nextDeck} />
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="admin-training-controls">
        <button
          type="button"
          className="admin-training-nav"
          onClick={() => step(-1)}
          disabled={index === 0}
          aria-label="Previous slide"
        >
          <ChevronLeft aria-hidden />
          <span>Back</span>
        </button>

        <nav className="admin-training-dots" aria-label="Slides">
          {deck.slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Slide ${i + 1}: ${s.title}`}
              className={`admin-training-dot${i === index ? ' is-active' : ''}`}
              onClick={() => goTo(i)}
            />
          ))}
        </nav>

        <button
          type="button"
          className="admin-training-nav is-primary"
          onClick={() => step(1)}
          disabled={index === count - 1}
          aria-label="Next slide"
        >
          <span>Next</span>
          <ChevronRight aria-hidden />
        </button>
      </footer>
    </div>
  )
}
