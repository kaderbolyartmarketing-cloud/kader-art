import type { PrintSizeDefinition } from '@/lib/products/print-sizes'
import { resolveMapKey } from '@/lib/products/print-sizes'

export type PrintMaterialKey = 'canvas' | 'paper'
export type PrintFrameKey = 'fullFrame' | 'scrollFrame' | 'noFrame'

export type PrintPricePayload = {
  canvas: Record<PrintFrameKey, Record<string, number>>
  paper: Record<PrintFrameKey, Record<string, number>>
}

const CANVAS_FRAMES_INPUT: readonly ('fullFrame' | 'scrollFrame')[] = ['fullFrame', 'scrollFrame']
const FRAMES_ALL: readonly PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']

export function emptyPrintPricePayload(): PrintPricePayload {
  return {
    canvas: { fullFrame: {}, scrollFrame: {}, noFrame: {} },
    paper: { fullFrame: {}, scrollFrame: {}, noFrame: {} },
  }
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  )
}

/** Parse admin USD string to cents; null if empty/invalid. */
export function usdInputToCents(raw: string | undefined): number | null {
  if (raw == null) return null
  const t = String(raw).trim()
  if (!t) return null
  const n = Number(t.replace(/,/g, ''))
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

function sanitizeCentsRecord(rec: unknown): Record<string, number> {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return {}
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(rec as Record<string, unknown>)) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) continue
    out[k] = Math.round(v)
  }
  return out
}

/** Read printPrices from product metadata (cents). */
export function metadataToPrintPricePayload(metadata: unknown): PrintPricePayload | undefined {
  if (!metadata || typeof metadata !== 'object' || metadata === null) return undefined
  const pp = (metadata as { printPrices?: unknown }).printPrices
  if (!pp || typeof pp !== 'object') return undefined
  const canvas = (pp as { canvas?: unknown }).canvas
  const paper = (pp as { paper?: unknown }).paper
  if (!canvas || typeof canvas !== 'object' || !paper || typeof paper !== 'object') return undefined
  const out = emptyPrintPricePayload()
  for (const frame of FRAMES_ALL) {
    out.canvas[frame] = sanitizeCentsRecord((canvas as Record<string, unknown>)[frame])
    out.paper[frame] = sanitizeCentsRecord((paper as Record<string, unknown>)[frame])
  }
  const hasAny =
    Object.values(out.canvas).some((m) => Object.keys(m).length > 0) ||
    Object.values(out.paper).some((m) => Object.keys(m).length > 0)
  return hasAny ? out : undefined
}

export type PrintPriceFormMaps = {
  canvas: { fullFrame: Record<string, string>; scrollFrame: Record<string, string>; unframe: Record<string, string> }
  paper: { fullFrame: Record<string, string>; unframe: Record<string, string> }
}

export function emptyPrintPriceFormMaps(): PrintPriceFormMaps {
  return {
    canvas: { fullFrame: {}, scrollFrame: {}, unframe: {} },
    paper: { fullFrame: {}, unframe: {} },
  }
}

/** Hydrate admin form inputs (USD strings) from stored cents payload. */
export function printPricePayloadToFormMaps(payload: PrintPricePayload | undefined): PrintPriceFormMaps {
  const out = emptyPrintPriceFormMaps()
  if (!payload) return out
  for (const f of CANVAS_FRAMES_INPUT) {
    for (const [size, cents] of Object.entries(payload.canvas[f])) {
      out.canvas[f][size] = (cents / 100).toFixed(2)
    }
  }
  for (const [size, cents] of Object.entries(payload.canvas.noFrame)) {
    out.canvas.unframe[size] = (cents / 100).toFixed(2)
  }
  for (const [size, cents] of Object.entries(payload.paper.fullFrame)) {
    out.paper.fullFrame[size] = (cents / 100).toFixed(2)
  }
  for (const [size, cents] of Object.entries(payload.paper.noFrame)) {
    out.paper.unframe[size] = (cents / 100).toFixed(2)
  }
  return out
}

/** Build DB payload from admin form (explicit prices per material/frame slot). */
export function buildPrintPricePayloadFromForm(
  printOptions: {
    canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
    paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  },
  priceInputs: PrintPriceFormMaps
): PrintPricePayload {
  const out = emptyPrintPricePayload()

  for (const f of CANVAS_FRAMES_INPUT) {
    for (const size of printOptions.canvas[f]) {
      const cents = usdInputToCents(priceInputs.canvas[f][size])
      if (cents != null && cents >= 0) {
        out.canvas[f][size] = cents
      }
    }
  }
  for (const size of printOptions.canvas.noFrame) {
    const cents = usdInputToCents(priceInputs.canvas.unframe[size])
    if (cents != null && cents >= 0) {
      out.canvas.noFrame[size] = cents
    }
  }

  for (const size of printOptions.paper.fullFrame) {
    const cents = usdInputToCents(priceInputs.paper.fullFrame[size])
    if (cents != null && cents >= 0) {
      out.paper.fullFrame[size] = cents
    }
  }
  for (const size of printOptions.paper.noFrame) {
    const cents = usdInputToCents(priceInputs.paper.unframe[size])
    if (cents != null && cents >= 0) {
      out.paper.noFrame[size] = cents
    }
  }

  return out
}

function frameLabel(material: PrintMaterialKey, frame: 'fullFrame' | 'scrollFrame' | 'noFrame'): string {
  if (material === 'paper' && frame === 'noFrame') return 'Unframe'
  if (material === 'canvas' && frame === 'noFrame') return 'Unframed'
  if (frame === 'fullFrame') return 'Full Frame'
  if (frame === 'scrollFrame') return 'Scroll Frame'
  return 'No Frame'
}

/** True if every enabled size has a positive price in the form maps. */
export function validatePrintPriceFormMaps(
  printOptions: {
    canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
    paper: { fullFrame: string[]; noFrame: string[] }
  },
  priceInputs: PrintPriceFormMaps
): { ok: true } | { ok: false; message: string } {
  for (const f of CANVAS_FRAMES_INPUT) {
    for (const size of printOptions.canvas[f]) {
      const cents = usdInputToCents(priceInputs.canvas[f][size])
      if (cents == null || cents <= 0) {
        return {
          ok: false,
          message: `Set a price greater than 0 for canvas / ${frameLabel('canvas', f)} / ${size}.`,
        }
      }
    }
  }
  for (const size of printOptions.canvas.noFrame) {
    const cents = usdInputToCents(priceInputs.canvas.unframe[size])
    if (cents == null || cents <= 0) {
      return {
        ok: false,
        message: `Set a price greater than 0 for canvas / Unframed / ${size}.`,
      }
    }
  }
  for (const size of printOptions.paper.fullFrame) {
    const cents = usdInputToCents(priceInputs.paper.fullFrame[size])
    if (cents == null || cents <= 0) {
      return {
        ok: false,
        message: `Set a price greater than 0 for paper / Full Frame / ${size}.`,
      }
    }
  }
  for (const size of printOptions.paper.noFrame) {
    const cents = usdInputToCents(priceInputs.paper.unframe[size])
    if (cents == null || cents <= 0) {
      return {
        ok: false,
        message: `Set a price greater than 0 for paper / Unframe / ${size}.`,
      }
    }
  }
  return { ok: true }
}

export function lookupPrintPriceCents(
  payload: PrintPricePayload | undefined,
  material: PrintMaterialKey,
  frame: PrintFrameKey,
  sizeKey: string,
  catalog: PrintSizeDefinition[] = []
): number | undefined {
  if (!payload) return undefined
  const map = payload[material]?.[frame]
  if (!map) return undefined
  const resolvedKey = resolveMapKey(sizeKey, map, catalog)
  if (!resolvedKey) return undefined
  const v = map[resolvedKey]
  return typeof v === 'number' && v >= 0 ? v : undefined
}

export type PrintOptionsForPricing = {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; noFrame: string[] }
}

export function printOptionsHasAnyFullScrollSize(printOptions: PrintOptionsForPricing): boolean {
  return (
    printOptions.canvas.fullFrame.length +
      printOptions.canvas.scrollFrame.length +
      printOptions.canvas.noFrame.length +
      printOptions.paper.fullFrame.length +
      printOptions.paper.noFrame.length >
    0
  )
}

/** Ensures every enabled admin size has a positive cents entry. */
/** All positive configured print prices (cents), for range display. */
export function collectPositivePrintPriceCents(payload: PrintPricePayload | undefined): number[] {
  if (!payload) return []
  const values: number[] = []
  for (const material of ['canvas', 'paper'] as const) {
    for (const frame of FRAMES_ALL) {
      for (const cents of Object.values(payload[material][frame])) {
        if (typeof cents === 'number' && cents > 0) values.push(cents)
      }
    }
  }
  return values
}

export function printPriceRangeCents(
  payload: PrintPricePayload | undefined
): { min: number; max: number } | null {
  const values = collectPositivePrintPriceCents(payload)
  if (values.length === 0) return null
  return { min: Math.min(...values), max: Math.max(...values) }
}

export function mergePrintPriceRanges(
  ranges: Array<{ min: number; max: number } | null | undefined>
): { min: number; max: number } | null {
  const mins: number[] = []
  const maxs: number[] = []
  for (const range of ranges) {
    if (!range) continue
    mins.push(range.min)
    maxs.push(range.max)
  }
  if (mins.length === 0) return null
  return { min: Math.min(...mins), max: Math.max(...maxs) }
}

export function formatUsdFromCents(
  amountCents: number,
  options?: { wholeDollars?: boolean }
): string {
  const wholeDollars = options?.wholeDollars ?? amountCents % 100 === 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: wholeDollars ? 0 : 2,
    maximumFractionDigits: wholeDollars ? 0 : 2,
  }).format(amountCents / 100)
}

/** e.g. `$120 – $450` or `$120` when min equals max. */
export function formatPrintPriceRangeLabel(
  range: { min: number; max: number },
  options?: { wholeDollars?: boolean }
): string {
  const wholeDollars = options?.wholeDollars ?? true
  if (range.min === range.max) {
    return formatUsdFromCents(range.min, { wholeDollars })
  }
  return `${formatUsdFromCents(range.min, { wholeDollars })} – ${formatUsdFromCents(range.max, { wholeDollars })}`
}

/**
 * Gallery / listing card price label.
 */
export function resolveGalleryPriceLabel(args: {
  isPrint: boolean
  variantCents: number
  printPrices?: PrintPricePayload
  /** Combined Pair + Individual range when bundle is enabled. */
  printBundleRange?: { min: number; max: number } | null
  /** Set + panel range for original artwork bundles. */
  originalBundleRange?: { min: number; max: number } | null
}): string {
  if (args.isPrint) {
    const range = args.printBundleRange ?? printPriceRangeCents(args.printPrices)
    if (range) return formatPrintPriceRangeLabel(range, { wholeDollars: true })
  } else if (args.originalBundleRange) {
    return formatPrintPriceRangeLabel(args.originalBundleRange, { wholeDollars: true })
  }
  if (args.variantCents > 0) {
    return formatUsdFromCents(args.variantCents, { wholeDollars: true })
  }
  return ''
}

export function assertPrintPricesCoverOptions(
  printOptions: PrintOptionsForPricing,
  prices: PrintPricePayload
): void {
  for (const f of CANVAS_FRAMES_INPUT) {
    for (const size of printOptions.canvas[f]) {
      const c = prices.canvas[f][size]
      if (typeof c !== 'number' || c <= 0) {
        throw new Error(
          `printPrices must include a positive amount (cents) for size "${size}" on canvas / ${f}.`
        )
      }
    }
  }
  for (const size of printOptions.canvas.noFrame) {
    const c = prices.canvas.noFrame[size]
    if (typeof c !== 'number' || c <= 0) {
      throw new Error(
        `printPrices must include a positive amount (cents) for size "${size}" on canvas / noFrame.`
      )
    }
  }
  for (const size of printOptions.paper.fullFrame) {
    const c = prices.paper.fullFrame[size]
    if (typeof c !== 'number' || c <= 0) {
      throw new Error(
        `printPrices must include a positive amount (cents) for size "${size}" on paper / fullFrame.`
      )
    }
  }
  for (const size of printOptions.paper.noFrame) {
    const c = prices.paper.noFrame[size]
    if (typeof c !== 'number' || c <= 0) {
      throw new Error(
        `printPrices must include a positive amount (cents) for size "${size}" on paper / noFrame.`
      )
    }
  }
}
