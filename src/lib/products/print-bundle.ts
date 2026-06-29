/**
 * Pair / Individual bundle config for Homme & Femme-style print products.
 * Stored in `products.metadata.printBundle`.
 */

import type { PrintOptionsShape, PrintMaterialKey, PrintFrameKey } from '@/lib/products/print-options-availability'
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

export type { PrintOptionsShape } from '@/lib/products/print-options-availability'
export type PrintEditionKey = 'pair' | 'individual'
export type PrintSideKey = 'homme' | 'femme'

export type PrintBundleEditionConfig = {
  allowedFrames: PrintFrameKey[]
  printOptions: PrintOptionsShape
  printPrices: PrintPricePayload
}

export type PrintBundleConfig = {
  enabled: boolean
  hommeImageUrl?: string
  femmeImageUrl?: string
  pair: PrintBundleEditionConfig
  individual: PrintBundleEditionConfig
}

export type PrintBundleEditionFormState = {
  allowedFrames: PrintFrameKey[]
  printOptions: PrintOptionsShape
  printPrices: PrintPriceFormMaps
}

export type PrintBundleFormState = {
  enabled: boolean
  hommeImageUrl: string
  femmeImageUrl: string
  pair: PrintBundleEditionFormState
  individual: PrintBundleEditionFormState
}

const ALL_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const CANVAS_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const PAPER_FRAMES: PrintFrameKey[] = ['fullFrame', 'noFrame']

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
  }
}

export function emptyPrintBundleFormState(): PrintBundleFormState {
  return {
    enabled: false,
    hommeImageUrl: '',
    femmeImageUrl: '',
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
  return raw.filter((f): f is PrintFrameKey => typeof f === 'string' && allowed.has(f as PrintFrameKey))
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
  }
  if (!raw || typeof raw !== 'object') return empty
  const row = raw as Record<string, unknown>
  const printOptions = parsePrintOptionsFromMetadata(row.printOptions)
  const printPrices =
    metadataToPrintPricePayload({ printPrices: row.printPrices }) ?? emptyPrintPricePayload()
  return {
    allowedFrames: sanitizeAllowedFrames(row.allowedFrames),
    printOptions,
    printPrices,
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
    hommeImageUrl: sanitizeImageUrl(row.hommeImageUrl),
    femmeImageUrl: sanitizeImageUrl(row.femmeImageUrl),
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
  }
}

export function printBundleFormFromMetadata(metadata: unknown): PrintBundleFormState {
  const bundle = metadataToPrintBundle(metadata)
  if (!bundle) return emptyPrintBundleFormState()
  return {
    enabled: true,
    hommeImageUrl: bundle.hommeImageUrl ?? '',
    femmeImageUrl: bundle.femmeImageUrl ?? '',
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
  side?: PrintSideKey | null
  fallbackUrl: string
}): string {
  const { bundle, edition, side, fallbackUrl } = args
  if (!bundle?.enabled) return fallbackUrl
  if (edition === 'individual' && side === 'homme' && bundle.hommeImageUrl) {
    return bundle.hommeImageUrl
  }
  if (edition === 'individual' && side === 'femme' && bundle.femmeImageUrl) {
    return bundle.femmeImageUrl
  }
  return fallbackUrl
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

export function getAvailableFramesForEdition(
  bundle: PrintBundleConfig,
  edition: PrintEditionKey,
  material: PrintMaterialKey
): PrintFrameKey[] {
  const config = bundle[edition]
  const allowed = new Set(config.allowedFrames)
  const opts = config.printOptions[material]
  return getFramesForMaterial(material).filter(
    (frame) => allowed.has(frame) && (opts[frame]?.length ?? 0) > 0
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

/** Union of materials configured across both editions. */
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
  sizeLabel: string
): number | undefined {
  return lookupPrintPriceCents(bundle[edition].printPrices, material, frame, sizeLabel)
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
  return {
    allowedFrames: [...edition.allowedFrames],
    printOptions,
    printPrices: buildPrintPricePayloadFromForm(printOptions, edition.printPrices),
  }
}

export function buildPrintBundlePayloadFromForm(
  form: PrintBundleFormState
): PrintBundleConfig | undefined {
  if (!form.enabled) return undefined
  const normalized = normalizePrintBundleFormForSave(form)
  const hommeUrl = normalized.hommeImageUrl.trim()
  const femmeUrl = normalized.femmeImageUrl.trim()
  return {
    enabled: true,
    ...(hommeUrl ? { hommeImageUrl: hommeUrl } : {}),
    ...(femmeUrl ? { femmeImageUrl: femmeUrl } : {}),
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

/**
 * Before validate/save: copy Pair allowed frames to Individual when Individual
 * has not been configured yet (common first-time admin workflow).
 */
export function normalizePrintBundleFormForSave(
  form: PrintBundleFormState
): PrintBundleFormState {
  if (!form.enabled) return form
  if (
    editionIsPristine(form.individual) &&
    form.pair.allowedFrames.length > 0
  ) {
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
  return validatePrintBundleForm({
    enabled: true,
    hommeImageUrl: bundle.hommeImageUrl ?? '',
    femmeImageUrl: bundle.femmeImageUrl ?? '',
    pair: printBundleEditionFormFromConfig(bundle.pair),
    individual: printBundleEditionFormFromConfig(bundle.individual),
  })
}

export function validatePrintBundleForm(
  form: PrintBundleFormState
): { ok: true } | { ok: false; message: string } {
  if (!form.enabled) return { ok: true }

  const normalized = normalizePrintBundleFormForSave(form)

  if (!normalized.hommeImageUrl.trim()) {
    return { ok: false, message: 'Upload or paste a Homme print image for Individual orders.' }
  }
  if (!normalized.femmeImageUrl.trim()) {
    return { ok: false, message: 'Upload or paste a Femme print image for Individual orders.' }
  }

  for (const edition of ['pair', 'individual'] as const) {
    const label = edition === 'pair' ? 'Pair' : 'Individual'
    const state = normalized[edition]
    if (state.allowedFrames.length === 0) {
      return {
        ok: false,
        message: `${label}: select at least one allowed frame type${edition === 'individual' ? ' on the Individual tab' : ''}.`,
      }
    }
    if (!editionHasConfiguredSizes(state)) {
      return {
        ok: false,
        message: `${label}: enable at least one print size${edition === 'individual' ? ' on the Individual tab (Homme/Femme share these prices)' : ''}.`,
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

export function getEditionLabel(edition: PrintEditionKey): string {
  return edition === 'pair' ? 'Pair' : 'Individual'
}

export function getSideLabel(side: PrintSideKey): string {
  return side === 'homme' ? 'Homme' : 'Femme'
}

export function formatBundleCartLineSuffix(args: {
  edition: PrintEditionKey
  side?: PrintSideKey | null
  material: PrintMaterialKey
  frame: PrintFrameKey
  size: string
  frameLabel: string
}): string {
  const parts = [getEditionLabel(args.edition)]
  if (args.edition === 'individual' && args.side) {
    parts.push(getSideLabel(args.side))
  }
  parts.push(args.material === 'canvas' ? 'Canvas' : 'Paper', args.frameLabel, args.size)
  return parts.join(', ')
}

export function buildBundleCartItemId(args: {
  productId: string | number
  edition: PrintEditionKey
  side?: PrintSideKey | null
  material: PrintMaterialKey
  frame: PrintFrameKey
  size: string
}): string {
  const sidePart = args.edition === 'individual' && args.side ? `-${args.side}` : ''
  return `${args.productId}-${args.edition}${sidePart}-${args.material}-${args.frame}-${args.size}`
}

/** Persist print metadata: bundle OR legacy printOptions/printPrices. */
export function buildProductPrintMetadata(args: {
  isPrint: boolean
  printBundle?: PrintBundleConfig | null
  printOptions?: PrintOptionsShape
  printPrices?: PrintPricePayload
}): Record<string, unknown> | null {
  if (!args.isPrint) return null
  if (args.printBundle?.enabled) {
    return { printBundle: args.printBundle }
  }
  if (args.printOptions) {
    return {
      printOptions: args.printOptions,
      ...(args.printPrices ? { printPrices: args.printPrices } : {}),
    }
  }
  return null
}
