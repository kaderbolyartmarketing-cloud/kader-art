/**
 * Print option prices live in `products.metadata.printPrices` (alongside `printOptions`).
 * Values are amount in **integer cents** per size label, keyed by material → frame → size string.
 */

export type PrintMaterialKey = 'canvas' | 'paper'
export type PrintFrameKey = 'fullFrame' | 'scrollFrame' | 'noFrame'

export type PrintPricePayload = {
  canvas: Record<PrintFrameKey, Record<string, number>>
  paper: Record<PrintFrameKey, Record<string, number>>
}

const FRAMES_INPUT: readonly ('fullFrame' | 'scrollFrame')[] = ['fullFrame', 'scrollFrame']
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
  canvas: { fullFrame: Record<string, string>; scrollFrame: Record<string, string> }
  paper: { fullFrame: Record<string, string>; scrollFrame: Record<string, string> }
}

export function emptyPrintPriceFormMaps(): PrintPriceFormMaps {
  return {
    canvas: { fullFrame: {}, scrollFrame: {} },
    paper: { fullFrame: {}, scrollFrame: {} },
  }
}

/** Hydrate admin form inputs (USD strings) from stored cents payload. */
export function printPricePayloadToFormMaps(payload: PrintPricePayload | undefined): PrintPriceFormMaps {
  const out = emptyPrintPriceFormMaps()
  if (!payload) return out
  for (const m of ['canvas', 'paper'] as const) {
    for (const f of FRAMES_INPUT) {
      for (const [size, cents] of Object.entries(payload[m][f])) {
        out[m][f][size] = (cents / 100).toFixed(2)
      }
    }
  }
  return out
}

/**
 * Build DB payload: cents for fullFrame + scrollFrame from form, then noFrame from full→scroll fallback per size.
 */
export function buildPrintPricePayloadFromForm(
  printOptions: {
    canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
    paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  },
  priceInputs: PrintPriceFormMaps
): PrintPricePayload {
  const out = emptyPrintPricePayload()
  for (const m of ['canvas', 'paper'] as const) {
    for (const f of FRAMES_INPUT) {
      for (const size of printOptions[m][f]) {
        const cents = usdInputToCents(priceInputs[m][f][size])
        if (cents != null && cents >= 0) {
          out[m][f][size] = cents
        }
      }
    }
    const noSizes = uniqueStrings([...printOptions[m].fullFrame, ...printOptions[m].scrollFrame])
    for (const size of noSizes) {
      const fullC = out[m].fullFrame[size]
      const scrC = out[m].scrollFrame[size]
      const chosen =
        typeof fullC === 'number' && fullC > 0
          ? fullC
          : typeof scrC === 'number' && scrC > 0
            ? scrC
            : undefined
      if (chosen != null) {
        out[m].noFrame[size] = chosen
      }
    }
  }
  return out
}

/** True if every enabled size has a positive price in the form maps. */
export function validatePrintPriceFormMaps(
  printOptions: {
    canvas: { fullFrame: string[]; scrollFrame: string[] }
    paper: { fullFrame: string[]; scrollFrame: string[] }
  },
  priceInputs: PrintPriceFormMaps
): { ok: true } | { ok: false; message: string } {
  for (const m of ['canvas', 'paper'] as const) {
    for (const f of FRAMES_INPUT) {
      for (const size of printOptions[m][f]) {
        const cents = usdInputToCents(priceInputs[m][f][size])
        if (cents == null || cents <= 0) {
          return {
            ok: false,
            message: `Set a price greater than 0 for ${m} / ${f === 'fullFrame' ? 'Full Frame' : 'Scroll Frame'} / ${size}.`,
          }
        }
      }
    }
  }
  return { ok: true }
}

export function lookupPrintPriceCents(
  payload: PrintPricePayload | undefined,
  material: PrintMaterialKey,
  frame: PrintFrameKey,
  sizeLabel: string
): number | undefined {
  if (!payload) return undefined
  const v = payload[material]?.[frame]?.[sizeLabel]
  return typeof v === 'number' && v >= 0 ? v : undefined
}

export type PrintOptionsFullScroll = {
  canvas: { fullFrame: string[]; scrollFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[] }
}

export function printOptionsHasAnyFullScrollSize(printOptions: PrintOptionsFullScroll): boolean {
  return (
    printOptions.canvas.fullFrame.length +
      printOptions.canvas.scrollFrame.length +
      printOptions.paper.fullFrame.length +
      printOptions.paper.scrollFrame.length >
    0
  )
}

/** Ensures every enabled fullFrame/scrollFrame size has a positive cents entry. */
export function assertPrintPricesCoverOptions(
  printOptions: PrintOptionsFullScroll,
  prices: PrintPricePayload
): void {
  for (const m of ['canvas', 'paper'] as const) {
    for (const f of FRAMES_INPUT) {
      for (const size of printOptions[m][f]) {
        const c = prices[m][f][size]
        if (typeof c !== 'number' || c <= 0) {
          throw new Error(
            `printPrices must include a positive amount (cents) for size "${size}" on ${m} / ${f}.`
          )
        }
      }
    }
  }
}
