/**
 * Set / Single bundle config for multi-panel print products (diptych, triptych, etc.).
 * Stored in `products.metadata.printBundle`.
 */

import type {
  PrintOptionsShape,
  PrintMaterialKey,
  PrintFrameKey,
  PrintMockupDisplaySizes,
  PrintMockupPlacement,
} from '@/lib/products/print-options-availability'
import {
  emptyPrintMockupDisplaySizes,
  parsePrintMockupDisplaySizes,
  sanitizePrintMockupBackgroundUrl,
  sanitizePrintMockupDisplaySizes,
  sanitizePrintMockupPlacement,
  MOCKUP_DISPLAY_IMAGE_ASPECT,
  MOCKUP_DISPLAY_LARGEST,
} from '@/lib/products/print-options-availability'
import {
  buildPrintPricePayloadFromForm,
  emptyPrintPricePayload,
  metadataToPrintPricePayload,
  printPricePayloadToFormMaps,
  printPriceRangeCents,
  mergePrintPriceRanges,
  lookupPrintPriceCents,
  validatePrintPriceFormMaps,
  type PrintPriceFormMaps,
  type PrintPricePayload,
  emptyPrintPriceFormMaps,
} from '@/lib/products/print-pricing'
import { resolveSizeDisplay, resolveSizeInches } from '@/lib/products/print-sizes'
import type { PrintSizeDefinition } from '@/lib/products/print-sizes'

export type { PrintOptionsShape } from '@/lib/products/print-options-availability'
export type PrintEditionKey = 'pair' | 'individual'

export type PrintBundlePanel = {
  id: string
  label: string
  imageUrl?: string
  sortOrder: number
}

export type PrintBundleEditionLabels = {
  pair?: string
  individual?: string
}

export type PrintBundleEditionConfig = {
  allowedFrames: PrintFrameKey[]
  printOptions: PrintOptionsShape
  printPrices: PrintPricePayload
  /** Wall mockup size per material + frame; shopper size selection does not change the mockup. */
  mockupDisplaySizes?: PrintMockupDisplaySizes
}

export type PrintBundleConfig = {
  enabled: boolean
  editionLabels?: PrintBundleEditionLabels
  panelSectionLabel?: string
  panels: PrintBundlePanel[]
  pair: PrintBundleEditionConfig
  individual: PrintBundleEditionConfig
}

export type PrintBundleEditionFormState = {
  allowedFrames: PrintFrameKey[]
  printOptions: PrintOptionsShape
  printPrices: PrintPriceFormMaps
  mockupDisplaySizes: PrintMockupDisplaySizes
}

export type PrintBundleFormState = {
  enabled: boolean
  editionLabels: { pair: string; individual: string }
  panelSectionLabel: string
  panels: PrintBundlePanel[]
  pair: PrintBundleEditionFormState
  individual: PrintBundleEditionFormState
}

const ALL_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const CANVAS_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const PAPER_FRAMES: PrintFrameKey[] = ['fullFrame', 'noFrame']

export const DEFAULT_EDITION_LABELS = { pair: 'Set', individual: 'Single' }
export const DEFAULT_PANEL_SECTION_LABEL = 'Panel'

export function emptyPrintOptionsShape(): PrintOptionsShape {
  return {
    canvas: { fullFrame: [], scrollFrame: [], noFrame: [] },
    paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
  }
}

export function emptyPrintBundleEditionFormState(): PrintBundleEditionFormState {
  return {
    allowedFrames: [],
    printOptions: emptyPrintOptionsShape(),
    printPrices: emptyPrintPriceFormMaps(),
    mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
  }
}

export function createDefaultPanels(): PrintBundlePanel[] {
  return [
    { id: 'panel-1', label: 'Panel 1', sortOrder: 0 },
    { id: 'panel-2', label: 'Panel 2', sortOrder: 1 },
  ]
}

export function emptyPrintBundleFormState(): PrintBundleFormState {
  return {
    enabled: false,
    editionLabels: { ...DEFAULT_EDITION_LABELS },
    panelSectionLabel: DEFAULT_PANEL_SECTION_LABEL,
    panels: createDefaultPanels(),
    pair: emptyPrintBundleEditionFormState(),
    individual: emptyPrintBundleEditionFormState(),
  }
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function sanitizeAllowedFrames(raw: unknown): PrintFrameKey[] {
  if (!Array.isArray(raw)) return []
  const allowed = new Set(ALL_FRAMES)
  const seen = new Set<PrintFrameKey>()
  const out: PrintFrameKey[] = []
  for (const f of raw) {
    if (typeof f !== 'string' || !allowed.has(f as PrintFrameKey)) continue
    const frame = f as PrintFrameKey
    if (seen.has(frame)) continue
    seen.add(frame)
    out.push(frame)
  }
  return out
}

function parsePrintOptionsFromMetadata(raw: unknown): PrintOptionsShape {
  const empty = emptyPrintOptionsShape()
  if (!raw || typeof raw !== 'object') return empty
  const row = raw as Record<string, unknown>
  const canvas = row.canvas
  const paper = row.paper
  if (!canvas || typeof canvas !== 'object' || !paper || typeof paper !== 'object') return empty

  const readList = (obj: unknown, key: string): string[] => {
    if (!obj || typeof obj !== 'object') return []
    const v = (obj as Record<string, unknown>)[key]
    if (!Array.isArray(v)) return []
    return v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
  }

  const paperNoFrame = readList(paper, 'noFrame')
  const legacyPaperScroll = readList(paper, 'scrollFrame')

  return {
    canvas: {
      fullFrame: readList(canvas, 'fullFrame'),
      scrollFrame: readList(canvas, 'scrollFrame'),
      noFrame: readList(canvas, 'noFrame'),
    },
    paper: {
      fullFrame: readList(paper, 'fullFrame'),
      scrollFrame: [],
      noFrame: paperNoFrame.length > 0 ? paperNoFrame : legacyPaperScroll,
    },
  }
}

function parseEditionConfig(raw: unknown): PrintBundleEditionConfig {
  const empty: PrintBundleEditionConfig = {
    allowedFrames: [],
    printOptions: emptyPrintOptionsShape(),
    printPrices: emptyPrintPricePayload(),
    mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
  }
  if (!raw || typeof raw !== 'object') return empty
  const row = raw as Record<string, unknown>
  const printOptions = parsePrintOptionsFromMetadata(row.printOptions)
  const printPrices =
    metadataToPrintPricePayload({ printPrices: row.printPrices }) ?? emptyPrintPricePayload()
  const mockupDisplaySizes = sanitizePrintMockupDisplaySizes(
    parsePrintMockupDisplaySizes(row.mockupDisplaySizes),
    printOptions
  )
  return {
    allowedFrames: sanitizeAllowedFrames(row.allowedFrames),
    printOptions,
    printPrices,
    mockupDisplaySizes,
  }
}

function slugPanelId(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'panel'
}

export function createPanelId(label?: string): string {
  return `${slugPanelId(label ?? 'panel')}-${crypto.randomUUID().slice(0, 8)}`
}

export function sortPanels(panels: PrintBundlePanel[]): PrintBundlePanel[] {
  return [...panels].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
}

function parsePanelsFromLegacy(row: Record<string, unknown>): PrintBundlePanel[] {
  if (Array.isArray(row.panels)) {
    const out: PrintBundlePanel[] = []
    row.panels.forEach((item, index) => {
      if (!item || typeof item !== 'object') return
      const p = item as Record<string, unknown>
      const label = typeof p.label === 'string' ? p.label.trim() : ''
      if (!label) return
      const id =
        typeof p.id === 'string' && p.id.trim() ? p.id.trim() : createPanelId(label)
      const sortOrder =
        typeof p.sortOrder === 'number' && Number.isFinite(p.sortOrder) ? p.sortOrder : index
      out.push({
        id,
        label,
        sortOrder,
        ...(sanitizeImageUrl(p.imageUrl) ? { imageUrl: sanitizeImageUrl(p.imageUrl) } : {}),
      })
    })
    if (out.length >= 2) return sortPanels(out)
  }

  const hommeUrl = sanitizeImageUrl(row.hommeImageUrl)
  const femmeUrl = sanitizeImageUrl(row.femmeImageUrl)
  const panels: PrintBundlePanel[] = []
  if (hommeUrl) {
    panels.push({ id: 'panel-1', label: 'Panel 1', imageUrl: hommeUrl, sortOrder: 0 })
  }
  if (femmeUrl) {
    panels.push({ id: 'panel-2', label: 'Panel 2', imageUrl: femmeUrl, sortOrder: 1 })
  }
  if (panels.length >= 2) return panels
  return createDefaultPanels()
}

function parseEditionLabels(raw: unknown): PrintBundleEditionLabels {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_EDITION_LABELS }
  const row = raw as Record<string, unknown>
  return {
    pair:
      typeof row.pair === 'string' && row.pair.trim()
        ? row.pair.trim()
        : DEFAULT_EDITION_LABELS.pair,
    individual:
      typeof row.individual === 'string' && row.individual.trim()
        ? row.individual.trim()
        : DEFAULT_EDITION_LABELS.individual,
  }
}

export function metadataToPrintBundle(metadata: unknown): PrintBundleConfig | undefined {
  if (!metadata || typeof metadata !== 'object') return undefined
  const raw = (metadata as { printBundle?: unknown }).printBundle
  if (!raw || typeof raw !== 'object') return undefined
  const row = raw as Record<string, unknown>
  const enabled = row.enabled === true
  if (!enabled) return undefined
  return {
    enabled: true,
    editionLabels: parseEditionLabels(row.editionLabels),
    panelSectionLabel:
      typeof row.panelSectionLabel === 'string' && row.panelSectionLabel.trim()
        ? row.panelSectionLabel.trim()
        : DEFAULT_PANEL_SECTION_LABEL,
    panels: parsePanelsFromLegacy(row),
    pair: parseEditionConfig(row.pair),
    individual: parseEditionConfig(row.individual),
  }
}

export function printBundleEditionFormFromConfig(
  config: PrintBundleEditionConfig
): PrintBundleEditionFormState {
  return {
    allowedFrames: [...config.allowedFrames],
    printOptions: {
      canvas: { ...config.printOptions.canvas, scrollFrame: [...config.printOptions.canvas.scrollFrame] },
      paper: {
        fullFrame: [...config.printOptions.paper.fullFrame],
        scrollFrame: [],
        noFrame: [...config.printOptions.paper.noFrame],
      },
    },
    printPrices: printPricePayloadToFormMaps(config.printPrices),
    mockupDisplaySizes: sanitizePrintMockupDisplaySizes(
      config.mockupDisplaySizes ?? emptyPrintMockupDisplaySizes(),
      config.printOptions
    ),
  }
}

export function printBundleFormFromMetadata(metadata: unknown): PrintBundleFormState {
  const bundle = metadataToPrintBundle(metadata)
  if (!bundle) return emptyPrintBundleFormState()
  const labels = bundle.editionLabels ?? DEFAULT_EDITION_LABELS
  return {
    enabled: true,
    editionLabels: {
      pair: labels.pair ?? DEFAULT_EDITION_LABELS.pair,
      individual: labels.individual ?? DEFAULT_EDITION_LABELS.individual,
    },
    panelSectionLabel: bundle.panelSectionLabel ?? DEFAULT_PANEL_SECTION_LABEL,
    panels: sortPanels(bundle.panels),
    pair: printBundleEditionFormFromConfig(bundle.pair),
    individual: printBundleEditionFormFromConfig(bundle.individual),
  }
}

export function bundleFormToLegacyPrintForm(bundle: PrintBundleFormState): {
  printOptions: PrintOptionsShape
  printPrices: PrintPriceFormMaps
} {
  const pair = bundle.pair
  const ind = bundle.individual

  const uniq = (values: string[]) =>
    Array.from(new Set(values.map((v) => String(v || '').trim()).filter(Boolean)))

  const mergeUsdMaps = (
    primary: Record<string, string>,
    secondary: Record<string, string>
  ): Record<string, string> => ({ ...secondary, ...primary })

  return {
    printOptions: {
      canvas: {
        fullFrame: uniq([
          ...pair.printOptions.canvas.fullFrame,
          ...ind.printOptions.canvas.fullFrame,
        ]),
        scrollFrame: uniq([
          ...pair.printOptions.canvas.scrollFrame,
          ...ind.printOptions.canvas.scrollFrame,
        ]),
        noFrame: uniq([...pair.printOptions.canvas.noFrame, ...ind.printOptions.canvas.noFrame]),
      },
      paper: {
        fullFrame: uniq([...pair.printOptions.paper.fullFrame, ...ind.printOptions.paper.fullFrame]),
        scrollFrame: [],
        noFrame: uniq([...pair.printOptions.paper.noFrame, ...ind.printOptions.paper.noFrame]),
      },
    },
    printPrices: {
      canvas: {
        fullFrame: mergeUsdMaps(
          pair.printPrices.canvas.fullFrame,
          ind.printPrices.canvas.fullFrame
        ),
        scrollFrame: mergeUsdMaps(
          pair.printPrices.canvas.scrollFrame,
          ind.printPrices.canvas.scrollFrame
        ),
        unframe: mergeUsdMaps(pair.printPrices.canvas.unframe, ind.printPrices.canvas.unframe),
      },
      paper: {
        fullFrame: mergeUsdMaps(pair.printPrices.paper.fullFrame, ind.printPrices.paper.fullFrame),
        unframe: mergeUsdMaps(pair.printPrices.paper.unframe, ind.printPrices.paper.unframe),
      },
    },
  }
}

export function resolveBundleDisplayImage(args: {
  bundle?: PrintBundleConfig | null
  edition?: PrintEditionKey | null
  panelId?: string | null
  fallbackUrl: string
}): string {
  const { bundle, edition, panelId, fallbackUrl } = args
  if (!bundle?.enabled) return fallbackUrl
  if (edition === 'individual' && panelId) {
    const panel = bundle.panels.find((p) => p.id === panelId)
    if (panel?.imageUrl) return panel.imageUrl
  }
  return fallbackUrl
}

/** Map legacy cart printSide to panel id (read-only compat). */
export function legacyPrintSideToPanelId(
  side: 'homme' | 'femme' | string | null | undefined,
  panels: PrintBundlePanel[]
): string | null {
  if (!side) return null
  const sorted = sortPanels(panels)
  if (side === 'homme') return sorted[0]?.id ?? null
  if (side === 'femme') return sorted[1]?.id ?? null
  return sorted.find((p) => p.id === side)?.id ?? null
}

export function resolveEditionPrintOptions(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey
): PrintOptionsShape {
  return bundle[edition].printOptions
}

export function resolveEditionPrintPrices(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey
): PrintPricePayload {
  return bundle[edition].printPrices
}

export function getFramesForMaterial(material: PrintMaterialKey): PrintFrameKey[] {
  return material === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
}

function frameValidForMaterial(frame: PrintFrameKey, material: PrintMaterialKey): boolean {
  if (material === 'paper') return frame === 'fullFrame' || frame === 'noFrame'
  return true
}

export function getAvailableFramesForEdition(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey,
  material: PrintMaterialKey
): PrintFrameKey[] {
  const config = bundle[edition]
  const opts = config.printOptions[material]
  return config.allowedFrames.filter(
    (frame) =>
      frameValidForMaterial(frame, material) && (opts[frame]?.length ?? 0) > 0
  )
}

export function materialHasSizesInEdition(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey,
  material: PrintMaterialKey
): boolean {
  return getAvailableFramesForEdition(bundle, edition, material).length > 0
}

export function getAvailablePrintMaterialsForEdition(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey
): PrintMaterialKey[] {
  const materials: PrintMaterialKey[] = []
  if (materialHasSizesInEdition(bundle, edition, 'canvas')) materials.push('canvas')
  if (materialHasSizesInEdition(bundle, edition, 'paper')) materials.push('paper')
  return materials
}

export function getAvailablePrintMaterialsForBundle(bundle: PrintBundleConfig): PrintMaterialKey[] {
  const set = new Set<PrintMaterialKey>()
  for (const edition of ['pair', 'individual'] as const) {
    for (const m of getAvailablePrintMaterialsForEdition(bundle, edition)) {
      set.add(m)
    }
  }
  return [...set]
}

export function printBundleHasAnyPricing(bundle: PrintBundleConfig): boolean {
  return (
    printPriceRangeCents(bundle.pair.printPrices) != null ||
    printPriceRangeCents(bundle.individual.printPrices) != null
  )
}

export function printBundlePriceRangeCents(
  bundle: PrintBundleConfig
): { min: number; max: number } | null {
  return mergePrintPriceRanges([
    printPriceRangeCents(bundle.pair.printPrices),
    printPriceRangeCents(bundle.individual.printPrices),
  ])
}

export function lookupPrintPriceCentsForEdition(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey,
  material: PrintMaterialKey,
  frame: PrintFrameKey,
  sizeKey: string,
  catalog: PrintSizeDefinition[] = []
): number | undefined {
  return lookupPrintPriceCents(bundle[edition].printPrices, material, frame, sizeKey, catalog)
}

export function buildPrintBundleEditionPayloadFromForm(
  edition: PrintBundleEditionFormState
): PrintBundleEditionConfig {
  const printOptions = {
    canvas: {
      fullFrame: edition.printOptions.canvas.fullFrame,
      scrollFrame: edition.printOptions.canvas.scrollFrame,
      noFrame: edition.printOptions.canvas.noFrame,
    },
    paper: {
      fullFrame: edition.printOptions.paper.fullFrame,
      scrollFrame: [] as string[],
      noFrame: edition.printOptions.paper.noFrame,
    },
  }
  const mockupDisplaySizes = sanitizePrintMockupDisplaySizes(
    edition.mockupDisplaySizes,
    printOptions
  )
  return {
    allowedFrames: [...edition.allowedFrames],
    printOptions,
    printPrices: buildPrintPricePayloadFromForm(printOptions, edition.printPrices),
    mockupDisplaySizes,
  }
}

export function buildPrintBundlePayloadFromForm(
  form: PrintBundleFormState
): PrintBundleConfig | undefined {
  if (!form.enabled) return undefined
  const normalized = normalizePrintBundleFormForSave(form)
  return {
    enabled: true,
    editionLabels: {
      pair: normalized.editionLabels.pair.trim() || DEFAULT_EDITION_LABELS.pair,
      individual:
        normalized.editionLabels.individual.trim() || DEFAULT_EDITION_LABELS.individual,
    },
    panelSectionLabel:
      normalized.panelSectionLabel.trim() || DEFAULT_PANEL_SECTION_LABEL,
    panels: sortPanels(
      normalized.panels.map((p, index) => ({
        id: p.id.trim(),
        label: p.label.trim(),
        sortOrder: index,
        ...(p.imageUrl?.trim() ? { imageUrl: p.imageUrl.trim() } : {}),
      }))
    ),
    pair: buildPrintBundleEditionPayloadFromForm(normalized.pair),
    individual: buildPrintBundleEditionPayloadFromForm(normalized.individual),
  }
}

function editionHasConfiguredSizes(edition: PrintBundleEditionFormState): boolean {
  const opts = edition.printOptions
  return (
    opts.canvas.fullFrame.length +
      opts.canvas.scrollFrame.length +
      opts.canvas.noFrame.length +
      opts.paper.fullFrame.length +
      opts.paper.noFrame.length >
    0
  )
}

function editionIsPristine(edition: PrintBundleEditionFormState): boolean {
  return edition.allowedFrames.length === 0 && !editionHasConfiguredSizes(edition)
}

export function normalizePrintBundleFormForSave(
  form: PrintBundleFormState
): PrintBundleFormState {
  if (!form.enabled) return form
  if (editionIsPristine(form.individual) && form.pair.allowedFrames.length > 0) {
    return {
      ...form,
      individual: {
        ...form.individual,
        allowedFrames: [...form.pair.allowedFrames],
      },
    }
  }
  return form
}

export function validatePrintBundleConfig(
  bundle: PrintBundleConfig
): { ok: true } | { ok: false; message: string } {
  return validatePrintBundleForm(printBundleFormFromMetadata({ printBundle: bundle }))
}

export function validatePrintBundleForm(
  form: PrintBundleFormState
): { ok: true } | { ok: false; message: string } {
  if (!form.enabled) return { ok: true }

  const normalized = normalizePrintBundleFormForSave(form)
  const setLabel = normalized.editionLabels.pair.trim() || DEFAULT_EDITION_LABELS.pair
  const singleLabel =
    normalized.editionLabels.individual.trim() || DEFAULT_EDITION_LABELS.individual

  if (normalized.panels.length < 2) {
    return { ok: false, message: 'Add at least two panels for the set bundle.' }
  }
  for (const panel of normalized.panels) {
    if (!panel.label.trim()) {
      return { ok: false, message: 'Each panel needs a label.' }
    }
  }
  const missingImage = normalized.panels.find((p) => !p.imageUrl?.trim())
  if (missingImage) {
    return {
      ok: false,
      message: `Upload an image for "${missingImage.label.trim()}" (used for Single edition).`,
    }
  }

  for (const edition of ['pair', 'individual'] as const) {
    const label = edition === 'pair' ? setLabel : singleLabel
    const state = normalized[edition]
    if (state.allowedFrames.length === 0) {
      return {
        ok: false,
        message: `${label}: select at least one allowed frame type${edition === 'individual' ? ` on the ${singleLabel} tab` : ''}.`,
      }
    }
    if (!editionHasConfiguredSizes(state)) {
      return {
        ok: false,
        message: `${label}: enable at least one print size${edition === 'individual' ? ` on the ${singleLabel} tab` : ''}.`,
      }
    }
    const optsCheck = {
      canvas: {
        fullFrame: state.printOptions.canvas.fullFrame,
        scrollFrame: state.printOptions.canvas.scrollFrame,
        noFrame: state.printOptions.canvas.noFrame,
      },
      paper: {
        fullFrame: state.printOptions.paper.fullFrame,
        noFrame: state.printOptions.paper.noFrame,
      },
    }
    const priceCheck = validatePrintPriceFormMaps(optsCheck, state.printPrices)
    if (!priceCheck.ok) {
      return { ok: false, message: `${label}: ${priceCheck.message}` }
    }
  }
  return { ok: true }
}

export function getEditionLabel(
  bundle: PrintBundleConfig | PrintBundleFormState,
  edition: PrintEditionKey
): string {
  const labels = bundle.editionLabels ?? DEFAULT_EDITION_LABELS
  if (edition === 'pair') {
    return labels.pair?.trim() || DEFAULT_EDITION_LABELS.pair
  }
  return labels.individual?.trim() || DEFAULT_EDITION_LABELS.individual
}

export function getPanelLabel(
  bundle: PrintBundleConfig | PrintBundleFormState,
  panelId: string
): string {
  const panel = bundle.panels.find((p) => p.id === panelId)
  return panel?.label?.trim() ?? panelId
}

export function formatBundleCartLineSuffix(args: {
  bundle: PrintBundleConfig | PrintBundleFormState
  edition: PrintEditionKey
  panelId?: string | null
  material: PrintMaterialKey
  frame: PrintFrameKey
  sizeKey: string
  frameLabel: string
  catalog?: PrintSizeDefinition[]
}): string {
  const parts = [getEditionLabel(args.bundle, args.edition)]
  if (args.edition === 'individual' && args.panelId) {
    parts.push(getPanelLabel(args.bundle, args.panelId))
  }
  const sizeDisplay = args.catalog?.length
    ? resolveSizeDisplay(args.sizeKey, args.catalog)
    : args.sizeKey
  parts.push(args.material === 'canvas' ? 'Canvas' : 'Paper', args.frameLabel, sizeDisplay)
  return parts.join(', ')
}

export function buildBundleCartItemId(args: {
  productId: string | number
  edition: PrintEditionKey
  panelId?: string | null
  material: PrintMaterialKey
  frame: PrintFrameKey
  sizeKey: string
}): string {
  const panelPart = args.edition === 'individual' && args.panelId ? `-${args.panelId}` : ''
  return `${args.productId}-${args.edition}${panelPart}-${args.material}-${args.frame}-${args.sizeKey}`
}

function pickLargestSizeId(
  sizes: string[],
  catalog: PrintSizeDefinition[]
): string | null {
  if (!sizes.length) return null
  let best: string | null = null
  let bestArea = -1
  for (const sizeId of sizes) {
    const dims = resolveSizeInches(sizeId, catalog)
    const area = dims ? dims.widthInches * dims.heightInches : 0
    if (area > bestArea) {
      bestArea = area
      best = sizeId
    } else if (best == null) {
      best = sizeId
    }
  }
  return best
}

/** Prefer largest Unframed size for mockup default; fall back across other frames. */
export function resolveDefaultPreviewSizeId(args: {
  printOptions: PrintOptionsShape
  allowedFrames: PrintFrameKey[]
  material: PrintMaterialKey
  catalog?: PrintSizeDefinition[]
}): string | null {
  const catalog = args.catalog ?? []

  const framePriority: PrintFrameKey[] = [
    'noFrame',
    ...args.allowedFrames.filter((f) => f !== 'noFrame'),
  ]

  const seen = new Set<PrintFrameKey>()
  for (const frame of framePriority) {
    if (seen.has(frame)) continue
    seen.add(frame)
    if (!frameValidForMaterial(frame, args.material)) continue
    const sizes = args.printOptions[args.material][frame]
    const picked = pickLargestSizeId(sizes ?? [], catalog)
    if (picked) return picked
  }
  return null
}

/**
 * Size id that drives wall mockup aspect / frame proportions.
 * Uses the admin display size for the active frame; never the shopper's cart size.
 * Returns null when the mockup should keep the artwork image’s natural aspect ratio
 * (admin “no size” / image aspect, or unset — the default).
 */
export function resolveMockupDisplaySizeId(args: {
  printOptions: PrintOptionsShape
  mockupDisplaySizes?: PrintMockupDisplaySizes | null
  material: PrintMaterialKey
  frame: PrintFrameKey | null | undefined
  allowedFrames: PrintFrameKey[]
  catalog?: PrintSizeDefinition[]
}): string | null {
  const catalog = args.catalog ?? []

  const resolveForFrame = (frame: PrintFrameKey): string | null => {
    if (!frameValidForMaterial(frame, args.material)) return null
    const sizes = args.printOptions[args.material][frame] ?? []
    const configured = args.mockupDisplaySizes?.[args.material]?.[frame]

    if (!configured || configured === MOCKUP_DISPLAY_IMAGE_ASPECT) {
      return null
    }
    if (configured === MOCKUP_DISPLAY_LARGEST) {
      return pickLargestSizeId(sizes, catalog)
    }
    if (sizes.includes(configured)) return configured
    // Stale catalog id — fall back to image aspect (do not force largest).
    return null
  }

  if (args.frame) {
    return resolveForFrame(args.frame)
  }

  // No frame selected: do not force a catalog aspect unless Unframed is explicitly configured.
  const noFrameConfigured = args.mockupDisplaySizes?.[args.material]?.noFrame
  if (!noFrameConfigured || noFrameConfigured === MOCKUP_DISPLAY_IMAGE_ASPECT) {
    return null
  }
  return resolveForFrame('noFrame')
}

export function buildProductPrintMetadata(args: {
  isPrint: boolean
  printBundle?: PrintBundleConfig | null
  printOptions?: PrintOptionsShape
  printPrices?: PrintPricePayload
  printFrameOrder?: { canvas: PrintFrameKey[]; paper: PrintFrameKey[] }
  mockupDisplaySizes?: PrintMockupDisplaySizes | null
  mockupPlacement?: PrintMockupPlacement | null
  mockupBackgroundUrl?: string | null
}): Record<string, unknown> | null {
  if (!args.isPrint) return null
  const placement = sanitizePrintMockupPlacement(args.mockupPlacement ?? null)
  const placementMeta = placement ? { printMockupPlacement: placement } : {}
  const customBackground = sanitizePrintMockupBackgroundUrl(args.mockupBackgroundUrl)
  const backgroundMeta = customBackground ? { printMockupBackgroundUrl: customBackground } : {}

  if (args.printBundle?.enabled) {
    return { printBundle: args.printBundle, ...placementMeta, ...backgroundMeta }
  }
  if (args.printOptions) {
    const mockupDisplaySizes = sanitizePrintMockupDisplaySizes(
      args.mockupDisplaySizes,
      args.printOptions
    )
    const hasMockupPick =
      Object.keys(mockupDisplaySizes.canvas).length > 0 ||
      Object.keys(mockupDisplaySizes.paper).length > 0
    return {
      printOptions: args.printOptions,
      ...(args.printPrices ? { printPrices: args.printPrices } : {}),
      ...(args.printFrameOrder ? { printFrameOrder: args.printFrameOrder } : {}),
      ...(hasMockupPick ? { printMockupDisplaySizes: mockupDisplaySizes } : {}),
      ...placementMeta,
      ...backgroundMeta,
    }
  }
  if (placement || customBackground) return { ...placementMeta, ...backgroundMeta }
  return null
}
