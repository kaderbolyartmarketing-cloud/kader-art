/**
 * Set / Single (pair, triple, …) for original artworks.
 * Stored in `products.metadata.originalBundle`. No sizes, materials, or frames.
 */

export type OriginalEditionKey = 'set' | 'individual'

export type OriginalBundlePanel = {
  id: string
  label: string
  imageUrl?: string
  sortOrder: number
  /** USD cents for this panel when sold individually. */
  priceCents: number
}

export type OriginalBundleEditionLabels = {
  set?: string
  individual?: string
}

export type OriginalBundleConfig = {
  enabled: boolean
  editionLabels?: OriginalBundleEditionLabels
  panelSectionLabel?: string
  panels: OriginalBundlePanel[]
  /** Full set / pair / triple price in USD cents. */
  setPriceCents: number
}

/** Admin form state — prices as USD strings. */
export type OriginalBundlePanelForm = {
  id: string
  label: string
  imageUrl?: string
  sortOrder: number
  priceUsd: string
}

export type OriginalBundleFormState = {
  enabled: boolean
  editionLabels: { set: string; individual: string }
  panelSectionLabel: string
  panels: OriginalBundlePanelForm[]
  setPriceUsd: string
}

export const DEFAULT_ORIGINAL_EDITION_LABELS = { set: 'Pair', individual: 'Single' }
export const DEFAULT_ORIGINAL_PANEL_SECTION_LABEL = 'Selection'

function clampNonNegativeCents(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.round(n)
}

export function parseUsdToCents(raw: unknown): number | null {
  if (raw === '' || raw === null || raw === undefined) return null
  const n = Number(String(raw).replace(/,/g, '').trim())
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

export function centsToUsdString(cents: number | null | undefined): string {
  if (cents == null || !Number.isFinite(cents)) return ''
  return (Math.round(cents) / 100).toFixed(2)
}

export function createOriginalPanelId(label?: string): string {
  const base = String(label || 'panel')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24)
  return `${base || 'panel'}-${Math.random().toString(36).slice(2, 8)}`
}

export function sortOriginalPanels<T extends { sortOrder: number }>(panels: T[]): T[] {
  return [...panels].sort((a, b) => a.sortOrder - b.sortOrder)
}

export function createDefaultOriginalPanels(): OriginalBundlePanelForm[] {
  return [
    { id: 'panel-1', label: 'Panel 1', sortOrder: 0, priceUsd: '' },
    { id: 'panel-2', label: 'Panel 2', sortOrder: 1, priceUsd: '' },
  ]
}

export function emptyOriginalBundleFormState(): OriginalBundleFormState {
  return {
    enabled: false,
    editionLabels: { ...DEFAULT_ORIGINAL_EDITION_LABELS },
    panelSectionLabel: DEFAULT_ORIGINAL_PANEL_SECTION_LABEL,
    panels: createDefaultOriginalPanels(),
    setPriceUsd: '',
  }
}

function parsePanel(raw: unknown, index: number): OriginalBundlePanel | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const label = typeof row.label === 'string' ? row.label.trim() : ''
  if (!label) return null
  const id =
    typeof row.id === 'string' && row.id.trim()
      ? row.id.trim()
      : createOriginalPanelId(label)
  const imageUrl =
    typeof row.imageUrl === 'string' && row.imageUrl.trim() ? row.imageUrl.trim() : undefined
  const sortOrder =
    typeof row.sortOrder === 'number' && Number.isFinite(row.sortOrder)
      ? row.sortOrder
      : index
  const priceCents = clampNonNegativeCents(
    typeof row.priceCents === 'number' ? row.priceCents : Number(row.priceCents)
  )
  return { id, label, imageUrl, sortOrder, priceCents }
}

export function metadataToOriginalBundle(metadata: unknown): OriginalBundleConfig | undefined {
  if (!metadata || typeof metadata !== 'object') return undefined
  const raw = (metadata as { originalBundle?: unknown }).originalBundle
  if (!raw || typeof raw !== 'object') return undefined
  const row = raw as Record<string, unknown>
  if (row.enabled !== true) return undefined

  const panelsRaw = Array.isArray(row.panels) ? row.panels : []
  const panels = panelsRaw
    .map((p, i) => parsePanel(p, i))
    .filter((p): p is OriginalBundlePanel => Boolean(p))

  if (panels.length < 2) return undefined

  const setPriceCents = clampNonNegativeCents(
    typeof row.setPriceCents === 'number' ? row.setPriceCents : Number(row.setPriceCents)
  )

  const editionLabelsRaw =
    row.editionLabels && typeof row.editionLabels === 'object'
      ? (row.editionLabels as Record<string, unknown>)
      : {}
  const editionLabels: OriginalBundleEditionLabels = {
    set:
      typeof editionLabelsRaw.set === 'string' && editionLabelsRaw.set.trim()
        ? editionLabelsRaw.set.trim()
        : undefined,
    individual:
      typeof editionLabelsRaw.individual === 'string' && editionLabelsRaw.individual.trim()
        ? editionLabelsRaw.individual.trim()
        : undefined,
  }

  const panelSectionLabel =
    typeof row.panelSectionLabel === 'string' && row.panelSectionLabel.trim()
      ? row.panelSectionLabel.trim()
      : undefined

  return {
    enabled: true,
    editionLabels,
    panelSectionLabel,
    panels: sortOriginalPanels(panels),
    setPriceCents,
  }
}

export function originalBundleFormFromMetadata(metadata: unknown): OriginalBundleFormState {
  const bundle = metadataToOriginalBundle(metadata)
  if (!bundle) return emptyOriginalBundleFormState()
  return {
    enabled: true,
    editionLabels: {
      set: bundle.editionLabels?.set || DEFAULT_ORIGINAL_EDITION_LABELS.set,
      individual: bundle.editionLabels?.individual || DEFAULT_ORIGINAL_EDITION_LABELS.individual,
    },
    panelSectionLabel: bundle.panelSectionLabel || DEFAULT_ORIGINAL_PANEL_SECTION_LABEL,
    panels: sortOriginalPanels(bundle.panels).map((p) => ({
      id: p.id,
      label: p.label,
      imageUrl: p.imageUrl,
      sortOrder: p.sortOrder,
      priceUsd: centsToUsdString(p.priceCents),
    })),
    setPriceUsd: centsToUsdString(bundle.setPriceCents),
  }
}

export function normalizeOriginalBundleFormForSave(
  form: OriginalBundleFormState
): OriginalBundleFormState {
  return {
    ...form,
    editionLabels: {
      set: form.editionLabels.set.trim() || DEFAULT_ORIGINAL_EDITION_LABELS.set,
      individual:
        form.editionLabels.individual.trim() || DEFAULT_ORIGINAL_EDITION_LABELS.individual,
    },
    panelSectionLabel:
      form.panelSectionLabel.trim() || DEFAULT_ORIGINAL_PANEL_SECTION_LABEL,
    panels: sortOriginalPanels(
      form.panels.map((p, i) => ({
        ...p,
        id: p.id?.trim() || createOriginalPanelId(p.label),
        label: p.label.trim() || `Panel ${i + 1}`,
        imageUrl: p.imageUrl?.trim() || undefined,
        sortOrder: i,
        priceUsd: p.priceUsd.trim(),
      }))
    ),
    setPriceUsd: form.setPriceUsd.trim(),
  }
}

export function buildOriginalBundlePayloadFromForm(
  form: OriginalBundleFormState
): OriginalBundleConfig | undefined {
  if (!form.enabled) return undefined
  const normalized = normalizeOriginalBundleFormForSave(form)
  const setPriceCents = parseUsdToCents(normalized.setPriceUsd)
  if (setPriceCents == null) return undefined

  const panels: OriginalBundlePanel[] = []
  for (const [i, p] of normalized.panels.entries()) {
    const priceCents = parseUsdToCents(p.priceUsd)
    if (priceCents == null) return undefined
    panels.push({
      id: p.id,
      label: p.label,
      imageUrl: p.imageUrl,
      sortOrder: i,
      priceCents,
    })
  }
  if (panels.length < 2) return undefined

  return {
    enabled: true,
    editionLabels: {
      set: normalized.editionLabels.set,
      individual: normalized.editionLabels.individual,
    },
    panelSectionLabel: normalized.panelSectionLabel,
    panels,
    setPriceCents,
  }
}

export function validateOriginalBundleForm(
  form: OriginalBundleFormState
): { ok: true } | { ok: false; message: string } {
  if (!form.enabled) return { ok: true }
  const normalized = normalizeOriginalBundleFormForSave(form)

  if (normalized.panels.length < 2) {
    return { ok: false, message: 'Add at least two panels for a set / single original.' }
  }

  const setCents = parseUsdToCents(normalized.setPriceUsd)
  if (setCents == null || setCents <= 0) {
    return { ok: false, message: 'Enter a set / pair price greater than 0.' }
  }

  for (const panel of normalized.panels) {
    if (!panel.label.trim()) {
      return { ok: false, message: 'Each panel needs a label.' }
    }
    if (!panel.imageUrl?.trim()) {
      return {
        ok: false,
        message: `Upload an image for “${panel.label || 'each panel'}” (used when selling as Single).`,
      }
    }
    const cents = parseUsdToCents(panel.priceUsd)
    if (cents == null || cents <= 0) {
      return {
        ok: false,
        message: `Enter a price greater than 0 for “${panel.label}”.`,
      }
    }
  }

  return { ok: true }
}

export function validateOriginalBundleConfig(
  bundle: OriginalBundleConfig
): { ok: true } | { ok: false; message: string } {
  return validateOriginalBundleForm(originalBundleFormFromMetadata({ originalBundle: bundle }))
}

export function originalBundleHasAnyPricing(bundle: OriginalBundleConfig): boolean {
  if (bundle.setPriceCents > 0) return true
  return bundle.panels.some((p) => p.priceCents > 0)
}

export function originalBundlePriceRangeCents(
  bundle: OriginalBundleConfig
): { min: number; max: number } | null {
  const prices = [
    bundle.setPriceCents,
    ...bundle.panels.map((p) => p.priceCents),
  ].filter((n) => Number.isFinite(n) && n > 0)
  if (!prices.length) return null
  return { min: Math.min(...prices), max: Math.max(...prices) }
}

export function getOriginalEditionLabel(
  bundle: OriginalBundleConfig | OriginalBundleFormState,
  edition: OriginalEditionKey
): string {
  const labels =
    'editionLabels' in bundle && bundle.editionLabels
      ? bundle.editionLabels
      : DEFAULT_ORIGINAL_EDITION_LABELS
  if (edition === 'set') {
    return labels.set?.trim() || DEFAULT_ORIGINAL_EDITION_LABELS.set
  }
  return labels.individual?.trim() || DEFAULT_ORIGINAL_EDITION_LABELS.individual
}

export function getOriginalPanelLabel(
  bundle: OriginalBundleConfig | OriginalBundleFormState,
  panelId: string
): string {
  const panel = bundle.panels.find((p) => p.id === panelId)
  return panel?.label?.trim() || panelId
}

export function lookupOriginalBundlePriceCents(
  bundle: OriginalBundleConfig,
  edition: OriginalEditionKey,
  panelId?: string | null
): number | null {
  if (edition === 'set') {
    return bundle.setPriceCents > 0 ? bundle.setPriceCents : null
  }
  if (!panelId) return null
  const panel = bundle.panels.find((p) => p.id === panelId)
  if (!panel || panel.priceCents <= 0) return null
  return panel.priceCents
}

export function resolveOriginalBundleDisplayImage(args: {
  bundle: OriginalBundleConfig
  edition: OriginalEditionKey | null
  panelId: string | null
  fallbackImage: string
}): string {
  if (args.edition === 'individual' && args.panelId) {
    const panel = args.bundle.panels.find((p) => p.id === args.panelId)
    if (panel?.imageUrl?.trim()) return panel.imageUrl.trim()
  }
  return args.fallbackImage
}

export function formatOriginalBundleCartLineSuffix(args: {
  bundle: OriginalBundleConfig
  edition: OriginalEditionKey
  panelId?: string | null
}): string {
  const parts = [getOriginalEditionLabel(args.bundle, args.edition)]
  if (args.edition === 'individual' && args.panelId) {
    parts.push(getOriginalPanelLabel(args.bundle, args.panelId))
  }
  return parts.join(', ')
}

export function buildOriginalBundleCartItemId(args: {
  productId: string | number
  edition: OriginalEditionKey
  panelId?: string | null
}): string {
  const panelPart = args.edition === 'individual' && args.panelId ? `-${args.panelId}` : ''
  return `${args.productId}-original-${args.edition}${panelPart}`
}

/** Merge original bundle into product metadata (non-print). */
export function buildProductOriginalMetadata(args: {
  isPrint: boolean
  originalBundle?: OriginalBundleConfig | null
  soldOut?: boolean
}): Record<string, unknown> | null {
  if (args.isPrint) return null
  const meta: Record<string, unknown> = {}
  if (args.originalBundle?.enabled) {
    meta.originalBundle = args.originalBundle
  }
  if (args.soldOut) {
    meta.soldOut = true
  }
  return Object.keys(meta).length > 0 ? meta : null
}

export function parseProductSoldOut(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') return false
  return (metadata as { soldOut?: unknown }).soldOut === true
}
