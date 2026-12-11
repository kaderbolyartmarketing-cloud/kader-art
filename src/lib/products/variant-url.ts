/**
 * Per-variant deep links.
 *
 * Prints are a single DB variant; the shopper picks material / frame / size (and, for bundles,
 * edition / panel) client-side and the price comes from `metadata`. This module gives every
 * valid combination its own URL on the existing slug page:
 *
 *   /artwork/prints/portraits/dreamer?material=canvas&frame=fullFrame&size=24x36
 *
 * The page pre-selects the combination and shows (and structured-data advertises) its price, which
 * is what Google Merchant Center requires of a product `link`. The canonical URL stays on the base
 * slug. Everything here is pure so the page, JSON-LD and the Merchant feed share one source of truth.
 */

import {
  getAvailableFramesForEdition,
  getAvailablePrintMaterialsForBundle,
  getEditionLabel,
  getPanelLabel,
  lookupPrintPriceCentsForEdition,
  materialHasSizesInEdition,
  sortPanels,
  type PrintBundleConfig,
  type PrintEditionKey,
} from '@/lib/products/print-bundle'
import {
  getAvailableFrameTypes,
  getAvailablePrintMaterials,
  getFrameTypeLabel,
  type PrintFrameKey,
  type PrintFrameOrder,
  type PrintMaterialKey,
  type PrintOptionsShape,
} from '@/lib/products/print-options-availability'
import {
  getOriginalEditionLabel,
  getOriginalPanelLabel,
  lookupOriginalBundlePriceCents,
  sortOriginalPanels,
  type OriginalBundleConfig,
  type OriginalEditionKey,
} from '@/lib/products/original-bundle'
import { lookupPrintPriceCents, type PrintPricePayload } from '@/lib/products/print-pricing'
import { resolveSizeDisplay, resolveSizeId, type PrintSizeDefinition } from '@/lib/products/print-sizes'

export const VARIANT_PARAM_KEYS = ['material', 'frame', 'size', 'edition', 'panel'] as const
export type VariantParamKey = (typeof VARIANT_PARAM_KEYS)[number]

/** Raw or validated selection. `edition` is a print edition (pair|individual) or original edition (set|individual). */
export type VariantSelection = {
  material?: PrintMaterialKey
  frame?: PrintFrameKey
  size?: string
  edition?: PrintEditionKey | OriginalEditionKey
  panel?: string
}

/** The slice of a product needed to enumerate and price variants. */
export type VariantSource = {
  isPrint?: boolean
  printOptions?: PrintOptionsShape
  printPrices?: PrintPricePayload
  printBundle?: PrintBundleConfig
  printFrameOrder?: PrintFrameOrder
  originalBundle?: OriginalBundleConfig
}

export type ProductVariantEntry = {
  /** Complete selection that fully identifies the variant. */
  selection: VariantSelection
  priceCents: number
}

export type ResolvedVariant = {
  /** Only the parts of the requested selection that are valid, in dependency order. */
  selection: VariantSelection
  /** True when the selection identifies one priced variant. */
  complete: boolean
  /** Explicit configured price in cents; null if incomplete or only a legacy estimate exists. */
  priceCents: number | null
}

type ParamInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | null
  | undefined

const MATERIALS: readonly PrintMaterialKey[] = ['canvas', 'paper']
const FRAMES: readonly PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const EDITIONS: readonly string[] = ['pair', 'individual', 'set']

function readParam(input: ParamInput, key: string): string | undefined {
  if (!input) return undefined
  if (input instanceof URLSearchParams) {
    return input.get(key)?.trim() || undefined
  }
  const v = input[key]
  const first = Array.isArray(v) ? v[0] : v
  return typeof first === 'string' && first.trim() ? first.trim() : undefined
}

/** Parse query params into a raw selection (enum fields type-checked, sizes/panels unvalidated). */
export function parseVariantParams(input: ParamInput): VariantSelection {
  const out: VariantSelection = {}
  const material = readParam(input, 'material')
  if (material && (MATERIALS as readonly string[]).includes(material)) {
    out.material = material as PrintMaterialKey
  }
  const frame = readParam(input, 'frame')
  if (frame && (FRAMES as readonly string[]).includes(frame)) {
    out.frame = frame as PrintFrameKey
  }
  const edition = readParam(input, 'edition')
  if (edition && EDITIONS.includes(edition)) {
    out.edition = edition as VariantSelection['edition']
  }
  const size = readParam(input, 'size')
  if (size) out.size = size
  const panel = readParam(input, 'panel')
  if (panel) out.panel = panel
  return out
}

/** Stable key order so the same variant always yields the same URL. */
export function buildVariantQuery(selection: VariantSelection): string {
  const params = new URLSearchParams()
  for (const key of VARIANT_PARAM_KEYS) {
    const value = selection[key]
    if (value) params.set(key, value)
  }
  return params.toString()
}

/** `basePath` may be relative (/artwork/...) or absolute; any existing query is replaced. */
export function buildVariantUrl(basePath: string, selection: VariantSelection): string {
  const base = basePath.split('?')[0].split('#')[0]
  const query = buildVariantQuery(selection)
  return query ? `${base}?${query}` : base
}

export function hasVariantParams(selection: VariantSelection): boolean {
  return VARIANT_PARAM_KEYS.some((k) => Boolean(selection[k]))
}

function sizeListFor(
  options: PrintOptionsShape | undefined,
  material: PrintMaterialKey,
  frame: PrintFrameKey
): string[] {
  return options?.[material]?.[frame] ?? []
}

/** Returns the canonical size key from `sizes` matching `requested` (ids or legacy labels). */
function matchSize(
  requested: string,
  sizes: string[],
  catalog: PrintSizeDefinition[]
): string | undefined {
  if (sizes.includes(requested)) return requested
  const id = resolveSizeId(requested, catalog)
  return sizes.find((s) => resolveSizeId(s, catalog) === id)
}

function isBundle(src: VariantSource): src is VariantSource & { printBundle: PrintBundleConfig } {
  return Boolean(src.isPrint && src.printBundle?.enabled)
}

function isOriginalBundle(
  src: VariantSource
): src is VariantSource & { originalBundle: OriginalBundleConfig } {
  return Boolean(!src.isPrint && src.originalBundle?.enabled)
}

/**
 * Validate a raw selection against the product, dependency order matching the product page:
 * prints:  material -> (edition -> panel) -> frame -> size
 * originals: edition -> panel
 */
export function resolveVariantSelection(
  src: VariantSource,
  raw: VariantSelection,
  catalog: PrintSizeDefinition[] = []
): ResolvedVariant {
  const selection: VariantSelection = {}
  const none: ResolvedVariant = { selection, complete: false, priceCents: null }

  if (isOriginalBundle(src)) {
    const bundle = src.originalBundle
    if (raw.edition !== 'set' && raw.edition !== 'individual') return none
    selection.edition = raw.edition
    if (raw.edition === 'set') {
      const cents = lookupOriginalBundlePriceCents(bundle, 'set')
      return { selection, complete: cents != null, priceCents: cents }
    }
    const panel = bundle.panels.find((p) => p.id === raw.panel)
    if (!panel) return none
    selection.panel = panel.id
    const cents = lookupOriginalBundlePriceCents(bundle, 'individual', panel.id)
    return { selection, complete: cents != null, priceCents: cents }
  }

  if (!src.isPrint) return none

  if (isBundle(src)) {
    const bundle = src.printBundle
    if (!raw.material || !getAvailablePrintMaterialsForBundle(bundle).includes(raw.material)) {
      return none
    }
    selection.material = raw.material

    if (raw.edition !== 'pair' && raw.edition !== 'individual') return none
    if (!materialHasSizesInEdition(bundle, raw.edition, raw.material)) return none
    selection.edition = raw.edition

    if (raw.edition === 'individual') {
      const panel = bundle.panels.find((p) => p.id === raw.panel)
      if (!panel) return none
      selection.panel = panel.id
    }

    const frames = getAvailableFramesForEdition(bundle, raw.edition, raw.material)
    if (!raw.frame || !frames.includes(raw.frame)) return none
    selection.frame = raw.frame

    const size = raw.size
      ? matchSize(
          raw.size,
          sizeListFor(bundle[raw.edition].printOptions, raw.material, raw.frame),
          catalog
        )
      : undefined
    if (!size) return none
    selection.size = size

    const cents =
      lookupPrintPriceCentsForEdition(bundle, raw.edition, raw.material, raw.frame, size, catalog) ??
      null
    return { selection, complete: cents != null && cents > 0, priceCents: cents }
  }

  // Plain print
  if (!raw.material || !getAvailablePrintMaterials(src.printOptions, src.printFrameOrder).includes(raw.material)) {
    return none
  }
  selection.material = raw.material

  const frames = getAvailableFrameTypes(src.printOptions, raw.material, src.printFrameOrder)
  if (!raw.frame || !frames.includes(raw.frame)) return none
  selection.frame = raw.frame

  const size = raw.size
    ? matchSize(raw.size, sizeListFor(src.printOptions, raw.material, raw.frame), catalog)
    : undefined
  if (!size) return none
  selection.size = size

  const cents = lookupPrintPriceCents(src.printPrices, raw.material, raw.frame, size, catalog) ?? null
  return { selection, complete: cents != null && cents > 0, priceCents: cents }
}

/**
 * Every purchasable combination with an explicit positive price. Combinations that only have a
 * legacy estimated price are intentionally omitted so feed and page can never disagree.
 */
export function enumerateVariants(
  src: VariantSource,
  catalog: PrintSizeDefinition[] = []
): ProductVariantEntry[] {
  const out: ProductVariantEntry[] = []

  if (isOriginalBundle(src)) {
    const bundle = src.originalBundle
    const setCents = lookupOriginalBundlePriceCents(bundle, 'set')
    if (setCents != null) out.push({ selection: { edition: 'set' }, priceCents: setCents })
    for (const panel of sortOriginalPanels(bundle.panels)) {
      const cents = lookupOriginalBundlePriceCents(bundle, 'individual', panel.id)
      if (cents != null) {
        out.push({ selection: { edition: 'individual', panel: panel.id }, priceCents: cents })
      }
    }
    return out
  }

  if (!src.isPrint) return out

  if (isBundle(src)) {
    const bundle = src.printBundle
    for (const material of getAvailablePrintMaterialsForBundle(bundle)) {
      for (const edition of ['pair', 'individual'] as const) {
        if (!materialHasSizesInEdition(bundle, edition, material)) continue
        const panelIds: (string | undefined)[] =
          edition === 'individual' ? sortPanels(bundle.panels).map((p) => p.id) : [undefined]
        for (const frame of getAvailableFramesForEdition(bundle, edition, material)) {
          for (const size of sizeListFor(bundle[edition].printOptions, material, frame)) {
            const cents = lookupPrintPriceCentsForEdition(bundle, edition, material, frame, size, catalog)
            if (cents == null || cents <= 0) continue
            for (const panel of panelIds) {
              out.push({
                selection: { material, edition, ...(panel ? { panel } : {}), frame, size },
                priceCents: cents,
              })
            }
          }
        }
      }
    }
    return out
  }

  for (const material of getAvailablePrintMaterials(src.printOptions, src.printFrameOrder)) {
    for (const frame of getAvailableFrameTypes(src.printOptions, material, src.printFrameOrder)) {
      for (const size of sizeListFor(src.printOptions, material, frame)) {
        const cents = lookupPrintPriceCents(src.printPrices, material, frame, size, catalog)
        if (cents == null || cents <= 0) continue
        out.push({ selection: { material, frame, size }, priceCents: cents })
      }
    }
  }
  return out
}

/** Filesystem/ID-safe token used to build stable per-variant ids (feed `id`, CAPI `content_ids`). */
function idToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Stable identifier for a product variant, shared by the Merchant feed and Meta events so the
 * catalog and the pixel/CAPI `content_ids` match. Base (no selection) returns the sku/slug as-is.
 */
export function buildVariantId(baseId: string, selection: VariantSelection): string {
  const parts = [baseId.trim()]
  for (const key of VARIANT_PARAM_KEYS) {
    const v = selection[key]
    if (v) parts.push(idToken(v))
  }
  return parts.filter(Boolean).join('-')
}

/**
 * Image of the individual panel a selection points at, when the admin uploaded one. Shared by the
 * Merchant feed and the page's structured data so both advertise the same image for a variant.
 */
export function variantPanelImageUrl(
  src: VariantSource,
  selection: VariantSelection
): string | undefined {
  if (selection.edition !== 'individual' || !selection.panel) return undefined
  const bundle = src.isPrint ? src.printBundle : src.originalBundle
  return bundle?.panels.find((p) => p.id === selection.panel)?.imageUrl || undefined
}

export type VariantDescription = {
  material?: string
  frame?: string
  size?: string
  edition?: string
  panel?: string
  /** All present parts joined for titles, e.g. "Canvas, Full Frame, 24 x 36 in". */
  label: string
}

/** Human readable labels for a selection (admin-configured edition/panel names respected). */
export function describeVariant(
  src: VariantSource,
  selection: VariantSelection,
  catalog: PrintSizeDefinition[] = []
): VariantDescription {
  const out: VariantDescription = { label: '' }
  if (selection.material) out.material = selection.material === 'canvas' ? 'Canvas' : 'Paper'
  if (selection.edition) {
    if (isOriginalBundle(src) && (selection.edition === 'set' || selection.edition === 'individual')) {
      out.edition = getOriginalEditionLabel(src.originalBundle, selection.edition)
    } else if (isBundle(src) && (selection.edition === 'pair' || selection.edition === 'individual')) {
      out.edition = getEditionLabel(src.printBundle, selection.edition)
    }
  }
  if (selection.panel) {
    if (isOriginalBundle(src)) out.panel = getOriginalPanelLabel(src.originalBundle, selection.panel)
    else if (isBundle(src)) out.panel = getPanelLabel(src.printBundle, selection.panel)
  }
  if (selection.frame) out.frame = getFrameTypeLabel(selection.frame, selection.material)
  if (selection.size) out.size = resolveSizeDisplay(selection.size, catalog)
  out.label = [out.edition, out.panel, out.material, out.frame, out.size].filter(Boolean).join(', ')
  return out
}
