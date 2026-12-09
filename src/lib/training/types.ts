/**
 * Training decks are plain data. The player turns each `layout` into a slide, so content can be
 * edited without touching UI code (and could later be rendered as video from the same data).
 */

export type DeckAudience = 'team' | 'super_admin'

/** Percent-based rectangle drawn over a screenshot (0 to 100 on both axes). */
export interface HighlightBox {
  x: number
  y: number
  w: number
  h: number
  label?: string
}

export interface ScreenshotRef {
  /** Path under `public/`, for example `/training/add-product/details.png`. */
  src: string
  alt: string
  /**
   * True until the image has been captured. The player shows a labelled placeholder instead, so
   * a deck is complete without images. The tests require a real file when this is not set.
   */
  pending?: true
}

interface SlideBase {
  /** Unique within its deck. Used for URL hashes and keys. */
  id: string
  title: string
}

export interface TitleSlide extends SlideBase {
  layout: 'title'
  subtitle: string
}

export interface StepsSlide extends SlideBase {
  layout: 'steps'
  intro?: string
  steps: { title: string; body?: string }[]
}

export interface FlowSlide extends SlideBase {
  layout: 'flow'
  intro?: string
  nodes: { label: string; detail?: string }[]
}

export interface CalloutSlide extends SlideBase {
  layout: 'callout'
  tone: 'tip' | 'warning' | 'info'
  body: string
  points?: string[]
}

export interface ShotSlide extends SlideBase {
  layout: 'shot'
  caption: string
  image: ScreenshotRef
  highlights: HighlightBox[]
}

export interface RecapSlide extends SlideBase {
  layout: 'recap'
  points: string[]
  /** Deck to suggest next. */
  nextDeckId?: string
}

export type Slide =
  | TitleSlide
  | StepsSlide
  | FlowSlide
  | CalloutSlide
  | ShotSlide
  | RecapSlide

export type SlideLayout = Slide['layout']

export const SLIDE_LAYOUTS: SlideLayout[] = ['title', 'steps', 'flow', 'callout', 'shot', 'recap']

export interface Deck {
  /** URL segment, `/admin/help/training/<id>`. Never rename once shared. */
  id: string
  title: string
  summary: string
  audience: DeckAudience
  /** Rough running time shown in the gallery. */
  minutes: number
  slides: Slide[]
}
