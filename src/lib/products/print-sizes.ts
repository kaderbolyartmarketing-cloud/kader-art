/**
 * Global print size catalog (stored in site_settings.print_size_catalog).
 * Product metadata uses size `label` strings in printOptions / printPrices keys.
 */

export const PRINT_SIZE_CATALOG_SETTING_KEY = 'print_size_catalog'

export type PrintMaterialKey = 'canvas' | 'paper'
/** Catalog / admin slot keys (paper uses unframe, not scrollFrame). */
export type CatalogApplyToSlot = 'fullFrame' | 'scrollFrame' | 'unframe'

export type PrintSizeApplyTo = {
  canvas: { fullFrame: boolean; scrollFrame: boolean; unframe: boolean }
  paper: { fullFrame: boolean; unframe: boolean }
}

export type CanvasAdminPrintSlot = {
  slot: 'fullFrame' | 'scrollFrame' | 'unframe'
  label: string
  optionsKey: 'fullFrame' | 'scrollFrame' | 'noFrame'
  priceKey: 'fullFrame' | 'scrollFrame' | 'unframe'
}

export type PaperAdminPrintSlot = {
  slot: 'fullFrame' | 'unframe'
  label: string
  optionsKey: 'fullFrame' | 'noFrame'
  priceKey: 'fullFrame' | 'unframe'
}

export type AdminPrintSlotConfig = CanvasAdminPrintSlot | PaperAdminPrintSlot

export const ADMIN_PRINT_SLOTS: {
  canvas: CanvasAdminPrintSlot[]
  paper: PaperAdminPrintSlot[]
} = {
  canvas: [
    { slot: 'fullFrame', label: 'Full Frame', optionsKey: 'fullFrame', priceKey: 'fullFrame' },
    { slot: 'scrollFrame', label: 'Scroll Frame', optionsKey: 'scrollFrame', priceKey: 'scrollFrame' },
    { slot: 'unframe', label: 'Unframed', optionsKey: 'noFrame', priceKey: 'unframe' },
  ],
  paper: [
    { slot: 'fullFrame', label: 'Full Frame', optionsKey: 'fullFrame', priceKey: 'fullFrame' },
    { slot: 'unframe', label: 'Unframe', optionsKey: 'noFrame', priceKey: 'unframe' },
  ],
}

export type PrintSizeDefinition = {
  id: string
  label: string
  sortOrder: number
  applyTo: PrintSizeApplyTo
}

export const DEFAULT_PRINT_SIZE_APPLY_TO: PrintSizeApplyTo = {
  canvas: { fullFrame: true, scrollFrame: true, unframe: true },
  paper: { fullFrame: true, unframe: true },
}

export const EMPTY_PRINT_SIZE_APPLY_TO: PrintSizeApplyTo = {
  canvas: { fullFrame: false, scrollFrame: false, unframe: false },
  paper: { fullFrame: false, unframe: false },
}

export const PRINT_SIZE_APPLY_TO_OPTIONS: {
  material: PrintMaterialKey
  slot: CatalogApplyToSlot
  label: string
}[] = [
  { material: 'canvas', slot: 'fullFrame', label: 'Canvas · Full Frame' },
  { material: 'canvas', slot: 'scrollFrame', label: 'Canvas · Scroll Frame' },
  { material: 'canvas', slot: 'unframe', label: 'Canvas · Unframed' },
  { material: 'paper', slot: 'fullFrame', label: 'Paper · Full Frame' },
  { material: 'paper', slot: 'unframe', label: 'Paper · Unframe' },
]

export const DEFAULT_PRINT_SIZE_CATALOG: PrintSizeDefinition[] = [
  { id: 'xs', label: 'XS (24" x 36")', sortOrder: 0, applyTo: { ...DEFAULT_PRINT_SIZE_APPLY_TO } },
  { id: 'small', label: 'Small (36" x 48")', sortOrder: 1, applyTo: { ...DEFAULT_PRINT_SIZE_APPLY_TO } },
  { id: 'medium', label: 'Medium (48" x 60")', sortOrder: 2, applyTo: { ...DEFAULT_PRINT_SIZE_APPLY_TO } },
  { id: 'large', label: 'Large (40" x 60")', sortOrder: 3, applyTo: { ...DEFAULT_PRINT_SIZE_APPLY_TO } },
  { id: 'xl', label: 'XL (43" x 79")', sortOrder: 4, applyTo: { ...DEFAULT_PRINT_SIZE_APPLY_TO } },
]

function slugFromLabel(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export function createPrintSizeId(label?: string): string {
  const base = label ? slugFromLabel(label) : 'size'
  return `${base || 'size'}-${crypto.randomUUID().slice(0, 8)}`
}

export function cloneApplyTo(applyTo: PrintSizeApplyTo): PrintSizeApplyTo {
  return {
    canvas: { ...applyTo.canvas },
    paper: { ...applyTo.paper },
  }
}

function parseApplyTo(raw: unknown): PrintSizeApplyTo {
  if (!raw || typeof raw !== 'object') {
    return cloneApplyTo(DEFAULT_PRINT_SIZE_APPLY_TO)
  }
  const row = raw as Record<string, unknown>
  const canvas = row.canvas
  const paper = row.paper
  const readBool = (obj: unknown, key: string, fallback: boolean) => {
    if (!obj || typeof obj !== 'object') return fallback
    const v = (obj as Record<string, unknown>)[key]
    return typeof v === 'boolean' ? v : fallback
  }
  const canvasObj = canvas && typeof canvas === 'object' ? (canvas as Record<string, unknown>) : null
  const paperObj = paper && typeof paper === 'object' ? (paper as Record<string, unknown>) : null
  const legacyPaperUnframe =
    readBool(paperObj, 'unframe', false) || readBool(paperObj, 'scrollFrame', true)

  return {
    canvas: {
      fullFrame: readBool(canvasObj, 'fullFrame', true),
      scrollFrame: readBool(canvasObj, 'scrollFrame', true),
      unframe: readBool(canvasObj, 'unframe', false),
    },
    paper: {
      fullFrame: readBool(paperObj, 'fullFrame', true),
      unframe: legacyPaperUnframe,
    },
  }
}

export function sizeAppliesToSlot(
  size: PrintSizeDefinition,
  material: PrintMaterialKey,
  slot: CatalogApplyToSlot
): boolean {
  if (material === 'canvas') {
    if (slot === 'fullFrame') return Boolean(size.applyTo.canvas.fullFrame)
    if (slot === 'scrollFrame') return Boolean(size.applyTo.canvas.scrollFrame)
    return Boolean(size.applyTo.canvas.unframe)
  }
  if (slot === 'scrollFrame') return false
  if (slot === 'fullFrame') return Boolean(size.applyTo.paper.fullFrame)
  return Boolean(size.applyTo.paper.unframe)
}

export function applyToHasAnySlot(applyTo: PrintSizeApplyTo): boolean {
  return (
    applyTo.canvas.fullFrame ||
    applyTo.canvas.scrollFrame ||
    applyTo.canvas.unframe ||
    applyTo.paper.fullFrame ||
    applyTo.paper.unframe
  )
}

export function toggleApplyToSlot(
  applyTo: PrintSizeApplyTo,
  material: PrintMaterialKey,
  slot: CatalogApplyToSlot,
  enabled: boolean
): PrintSizeApplyTo {
  if (material === 'canvas') {
    if (slot === 'fullFrame') {
      return { ...applyTo, canvas: { ...applyTo.canvas, fullFrame: enabled } }
    }
    if (slot === 'scrollFrame') {
      return { ...applyTo, canvas: { ...applyTo.canvas, scrollFrame: enabled } }
    }
    return { ...applyTo, canvas: { ...applyTo.canvas, unframe: enabled } }
  }
  if (slot === 'scrollFrame') return applyTo
  if (slot === 'fullFrame') {
    return { ...applyTo, paper: { ...applyTo.paper, fullFrame: enabled } }
  }
  return { ...applyTo, paper: { ...applyTo.paper, unframe: enabled } }
}

export function sortPrintSizes(sizes: PrintSizeDefinition[]): PrintSizeDefinition[] {
  return [...sizes].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
}

export function parsePrintSizeCatalog(raw: unknown): PrintSizeDefinition[] {
  if (!raw) return DEFAULT_PRINT_SIZE_CATALOG.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))

  let parsed: unknown = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return DEFAULT_PRINT_SIZE_CATALOG.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))
    }
  }

  if (!Array.isArray(parsed)) {
    return DEFAULT_PRINT_SIZE_CATALOG.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))
  }

  const out: PrintSizeDefinition[] = []
  const seenIds = new Set<string>()
  const seenLabels = new Set<string>()

  parsed.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const row = item as Record<string, unknown>
    const label = typeof row.label === 'string' ? row.label.trim() : ''
    if (!label) return
    const labelKey = label.toLowerCase()
    if (seenLabels.has(labelKey)) return

    let id = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : createPrintSizeId(label)
    while (seenIds.has(id)) {
      id = createPrintSizeId(label)
    }
    seenIds.add(id)
    seenLabels.add(labelKey)

    const sortOrder =
      typeof row.sortOrder === 'number' && Number.isFinite(row.sortOrder) ? row.sortOrder : index

    const hasApplyTo = row.applyTo != null
    out.push({
      id,
      label,
      sortOrder,
      applyTo: hasApplyTo ? parseApplyTo(row.applyTo) : cloneApplyTo(DEFAULT_PRINT_SIZE_APPLY_TO),
    })
  })

  if (out.length === 0) {
    return DEFAULT_PRINT_SIZE_CATALOG.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))
  }
  return sortPrintSizes(out)
}

export function validatePrintSizeCatalog(sizes: PrintSizeDefinition[]): string | null {
  if (sizes.length === 0) return 'Add at least one print size.'
  const ids = new Set<string>()
  const labels = new Set<string>()
  for (const s of sizes) {
    if (!s.id.trim()) return 'Each size needs an id.'
    if (ids.has(s.id)) return 'Duplicate size ids are not allowed.'
    ids.add(s.id)
    const label = s.label.trim()
    if (!label) return 'Each size needs a label (e.g. XS (24" x 36")).'
    const labelKey = label.toLowerCase()
    if (labels.has(labelKey)) return 'Size labels must be unique.'
    labels.add(labelKey)
    if (!applyToHasAnySlot(s.applyTo)) {
      return `Select at least one apply-to option for "${label}".`
    }
  }
  return null
}

export function normalizePrintSizeCatalogForSave(sizes: PrintSizeDefinition[]): PrintSizeDefinition[] {
  return sortPrintSizes(
    sizes.map((s, index) => ({
      id: s.id.trim(),
      label: s.label.trim(),
      sortOrder: index,
      applyTo: cloneApplyTo(s.applyTo),
    }))
  )
}

/** Labels eligible for a material/frame slot from the catalog (+ legacy extras already on the product). */
export function printSizeLabelsForSlot(
  catalog: PrintSizeDefinition[],
  material: PrintMaterialKey,
  slot: CatalogApplyToSlot,
  extraLabels: string[] = []
): string[] {
  const labels: string[] = []
  const seen = new Set<string>()

  for (const size of sortPrintSizes(catalog)) {
    if (!sizeAppliesToSlot(size, material, slot)) continue
    const label = size.label.trim()
    if (!label) continue
    const key = label.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    labels.push(label)
  }

  for (const label of extraLabels) {
    const t = label.trim()
    if (!t) continue
    const key = t.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    labels.push(t)
  }

  return labels
}

/** Labels used on a product form's print options / prices. */
export function collectPrintSizeLabelsFromForm(printOptions: {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
}): string[] {
  const labels = new Set<string>()
  for (const material of ['canvas', 'paper'] as const) {
    for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
      for (const label of printOptions[material][frame]) {
        const t = String(label || '').trim()
        if (t) labels.add(t)
      }
    }
  }
  return [...labels]
}

type PrintOptionsShape = {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
}

type PrintPricesShape = {
  canvas: { fullFrame: Record<string, string>; scrollFrame: Record<string, string>; unframe: Record<string, string> }
  paper: { fullFrame: Record<string, string>; unframe: Record<string, string> }
}

function replaceInList(list: string[], from: string, to: string): string[] {
  if (!from) return list
  if (!to) return list.filter((s) => s !== from)
  return list.map((s) => (s === from ? to : s))
}

function remapPriceMap(map: Record<string, string>, from: string, to: string): Record<string, string> {
  if (!from || !(from in map)) return map
  if (!to) {
    const { [from]: _removed, ...rest } = map
    return rest
  }
  const { [from]: value, ...rest } = map
  return { ...rest, [to]: value }
}

/** Keep product form selections in sync when a catalog label is renamed or removed. */
export function applyPrintSizeLabelChange(
  printOptions: PrintOptionsShape,
  printPrices: PrintPricesShape,
  change: { from: string; to: string }
): { printOptions: PrintOptionsShape; printPrices: PrintPricesShape } {
  const { from, to } = change
  if (!from) return { printOptions, printPrices }

  const nextOptions: PrintOptionsShape = {
    canvas: {
      fullFrame: replaceInList(printOptions.canvas.fullFrame, from, to),
      scrollFrame: replaceInList(printOptions.canvas.scrollFrame, from, to),
      noFrame: replaceInList(printOptions.canvas.noFrame, from, to),
    },
    paper: {
      fullFrame: replaceInList(printOptions.paper.fullFrame, from, to),
      scrollFrame: replaceInList(printOptions.paper.scrollFrame, from, to),
      noFrame: replaceInList(printOptions.paper.noFrame, from, to),
    },
  }

  const nextPrices: PrintPricesShape = {
    canvas: {
      fullFrame: remapPriceMap(printPrices.canvas.fullFrame, from, to),
      scrollFrame: remapPriceMap(printPrices.canvas.scrollFrame, from, to),
      unframe: remapPriceMap(printPrices.canvas.unframe, from, to),
    },
    paper: {
      fullFrame: remapPriceMap(printPrices.paper.fullFrame, from, to),
      unframe: remapPriceMap(printPrices.paper.unframe, from, to),
    },
  }

  return { printOptions: nextOptions, printPrices: nextPrices }
}

/** Drop product selections that no longer match catalog apply-to rules. */
export function syncFormPrintOptionsWithCatalog(
  printOptions: PrintOptionsShape,
  printPrices: PrintPricesShape,
  catalog: PrintSizeDefinition[]
): { printOptions: PrintOptionsShape; printPrices: PrintPricesShape } {
  const catalogByLabel = new Map(catalog.map((s) => [s.label.trim().toLowerCase(), s]))

  const nextOptions: PrintOptionsShape = {
    canvas: { fullFrame: [], scrollFrame: [], noFrame: [] },
    paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
  }
  const nextPrices: PrintPricesShape = {
    canvas: { fullFrame: {}, scrollFrame: {}, unframe: {} },
    paper: { fullFrame: {}, unframe: {} },
  }

  for (const slot of ADMIN_PRINT_SLOTS.canvas) {
    nextOptions.canvas[slot.optionsKey] = printOptions.canvas[slot.optionsKey].filter((label) => {
      const cat = catalogByLabel.get(label.trim().toLowerCase())
      if (!cat) return true
      return sizeAppliesToSlot(cat, 'canvas', slot.slot)
    })
    for (const label of nextOptions.canvas[slot.optionsKey]) {
      const price = printPrices.canvas[slot.priceKey][label]
      if (price != null && price !== '') {
        nextPrices.canvas[slot.priceKey][label] = price
      }
    }
  }

  for (const slot of ADMIN_PRINT_SLOTS.paper) {
    nextOptions.paper[slot.optionsKey] = printOptions.paper[slot.optionsKey].filter((label) => {
      const cat = catalogByLabel.get(label.trim().toLowerCase())
      if (!cat) return true
      return sizeAppliesToSlot(cat, 'paper', slot.slot)
    })
    for (const label of nextOptions.paper[slot.optionsKey]) {
      const price = printPrices.paper[slot.priceKey][label]
      if (price != null && price !== '') {
        nextPrices.paper[slot.priceKey][label] = price
      }
    }
  }

  return { printOptions: nextOptions, printPrices: nextPrices }
}
