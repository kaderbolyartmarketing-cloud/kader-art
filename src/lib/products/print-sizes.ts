/**
 * Global print size catalog (stored in site_settings.print_size_catalog).
 * Product metadata uses catalog size IDs in printOptions / printPrices keys.
 */

export const PRINT_SIZE_CATALOG_SETTING_KEY = 'print_size_catalog'

export type PrintMaterialKey = 'canvas' | 'paper'
/** Catalog / admin slot keys (paper uses unframe, not scrollFrame). */
export type CatalogApplyToSlot = 'fullFrame' | 'scrollFrame' | 'unframe'

export type PrintSizeUnit = 'in' | 'ft'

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
  width: number
  height: number
  unit: PrintSizeUnit
  sortOrder: number
  applyTo: PrintSizeApplyTo
  /** @deprecated derived display; kept during migration */
  label?: string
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

function catalogEntry(
  id: string,
  width: number,
  height: number,
  unit: PrintSizeUnit,
  sortOrder: number
): PrintSizeDefinition {
  return {
    id,
    width,
    height,
    unit,
    sortOrder,
    applyTo: cloneApplyTo(DEFAULT_PRINT_SIZE_APPLY_TO),
  }
}

export const DEFAULT_PRINT_SIZE_CATALOG: PrintSizeDefinition[] = [
  catalogEntry('xs', 24, 36, 'in', 0),
  catalogEntry('small', 36, 48, 'in', 1),
  catalogEntry('medium', 48, 60, 'in', 2),
  catalogEntry('large', 40, 60, 'in', 3),
  catalogEntry('xl', 43, 79, 'in', 4),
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

export function normalizePrintSizeLabelInput(label: string): string {
  return label
    .trim()
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
}

export function formatPrintSizeLabel(size: {
  width: number
  height: number
  unit: PrintSizeUnit
}): string {
  const w = Number(size.width)
  const h = Number(size.height)
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return ''
  const suffix = size.unit === 'ft' ? "'" : '"'
  return `${w}${suffix} x ${h}${suffix}`
}

export function parsePrintSizeLabel(
  label: string
): { width: number; height: number; unit: PrintSizeUnit } | null {
  const t = normalizePrintSizeLabelInput(label)
  if (!t) return null

  const parenMatch = t.match(/\(([^)]+)\)\s*$/)
  const dimensionPart = parenMatch ? parenMatch[1] : t

  const feetMatch = dimensionPart.match(
    /(\d+(?:\.\d+)?)\s*['′]\s*x\s*(\d+(?:\.\d+)?)\s*['′]?/i
  )
  if (feetMatch) {
    const width = Number(feetMatch[1])
    const height = Number(feetMatch[2])
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return { width, height, unit: 'ft' }
    }
  }

  const inchMatch = dimensionPart.match(
    /(\d+(?:\.\d+)?)\s*["″]?\s*x\s*(\d+(?:\.\d+)?)\s*["″]?/i
  )
  if (inchMatch) {
    const width = Number(inchMatch[1])
    const height = Number(inchMatch[2])
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return { width, height, unit: 'in' }
    }
  }

  return null
}

/**
 * Parse a generated size id (`size-4x6-ft`, `size-24-5x70-5-in`) back into dimensions. Ids carry
 * their own unit, so this never guesses. `parsePrintSizeLabel` must NOT be used on ids: it finds
 * "4x6" inside "size-4x6-ft" and calls it inches.
 */
export function parsePrintSizeId(
  key: string
): { width: number; height: number; unit: PrintSizeUnit } | null {
  const match = key.trim().match(/^size-(\d+(?:-\d+)?)x(\d+(?:-\d+)?)-(in|ft)$/)
  if (!match) return null
  const width = Number(match[1].replace('-', '.'))
  const height = Number(match[2].replace('-', '.'))
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  return { width, height, unit: match[3] as PrintSizeUnit }
}

/** Dimensions from a catalog key: a generated id first (unit is explicit), then a label. */
function parseSizeKey(key: string): { width: number; height: number; unit: PrintSizeUnit } | null {
  return parsePrintSizeId(key) ?? parsePrintSizeLabel(key)
}

export function printSizeToInches(size: {
  width: number
  height: number
  unit: PrintSizeUnit
}): { widthInches: number; heightInches: number } {
  const factor = size.unit === 'ft' ? 12 : 1
  return {
    widthInches: size.width * factor,
    heightInches: size.height * factor,
  }
}

export function aspectRatioKey(size: {
  width: number
  height: number
  unit: PrintSizeUnit
}): string {
  const { widthInches, heightInches } = printSizeToInches(size)
  return `${widthInches}:${heightInches}`
}

export function sizeDimensionKey(size: {
  width: number
  height: number
  unit: PrintSizeUnit
}): string {
  return `${size.width}x${size.height}:${size.unit}`
}

function backfillSizeDimensions(row: Record<string, unknown>, label: string): {
  width: number
  height: number
  unit: PrintSizeUnit
} | null {
  const width = typeof row.width === 'number' ? row.width : Number(row.width)
  const height = typeof row.height === 'number' ? row.height : Number(row.height)
  const unit = row.unit === 'ft' || row.unit === 'in' ? row.unit : null
  if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 && unit) {
    return { width, height, unit }
  }
  return parsePrintSizeLabel(label)
}

export function findSizeInCatalog(
  key: string,
  catalog: PrintSizeDefinition[]
): PrintSizeDefinition | undefined {
  const t = normalizePrintSizeLabelInput(key)
  if (!t) return undefined

  const byId = catalog.find((s) => s.id === t)
  if (byId) return byId

  const lower = t.toLowerCase()
  for (const size of catalog) {
    if (size.label?.trim().toLowerCase() === lower) return size
    if (formatPrintSizeLabel(size).toLowerCase() === lower) return size
  }

  const parsed = parseSizeKey(t)
  if (parsed) {
    const key = sizeDimensionKey(parsed)
    return catalog.find((s) => sizeDimensionKey(s) === key)
  }

  return undefined
}

export function resolveSizeId(key: string, catalog: PrintSizeDefinition[]): string {
  return findSizeInCatalog(key, catalog)?.id ?? key.trim()
}

export function resolveSizeDisplay(key: string, catalog: PrintSizeDefinition[]): string {
  const size = findSizeInCatalog(key, catalog)
  if (size) return formatPrintSizeLabel(size)
  const parsed = parseSizeKey(key)
  if (parsed) return formatPrintSizeLabel(parsed)
  return key.trim()
}

export function resolveSizeInches(
  key: string,
  catalog: PrintSizeDefinition[]
): { widthInches: number; heightInches: number } | null {
  const size = findSizeInCatalog(key, catalog)
  if (size) return printSizeToInches(size)
  const parsed = parseSizeKey(key)
  if (parsed) return printSizeToInches(parsed)
  return null
}

/** Resolve a price/options key against a map that may use ids or legacy labels. */
export function resolveMapKey(
  sizeKey: string,
  map: Record<string, unknown>,
  catalog: PrintSizeDefinition[] = []
): string | undefined {
  const t = sizeKey.trim()
  if (!t) return undefined
  if (t in map) return t

  const resolvedId = resolveSizeId(t, catalog)
  if (resolvedId !== t && resolvedId in map) return resolvedId

  for (const key of Object.keys(map)) {
    if (resolveSizeId(key, catalog) === resolvedId) return key
  }

  return undefined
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
  return [...sizes].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      formatPrintSizeLabel(a).localeCompare(formatPrintSizeLabel(b))
  )
}

export function parsePrintSizeCatalog(raw: unknown): PrintSizeDefinition[] {
  if (!raw) {
    return DEFAULT_PRINT_SIZE_CATALOG.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))
  }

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
  const seenDimensions = new Set<string>()

  parsed.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const row = item as Record<string, unknown>
    const label = typeof row.label === 'string' ? row.label.trim() : ''
    const dims = backfillSizeDimensions(row, label)
    if (!dims) return

    const dimKey = sizeDimensionKey(dims)
    if (seenDimensions.has(dimKey)) return

    let id = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : createPrintSizeId()
    while (seenIds.has(id)) {
      id = createPrintSizeId()
    }
    seenIds.add(id)
    seenDimensions.add(dimKey)

    const sortOrder =
      typeof row.sortOrder === 'number' && Number.isFinite(row.sortOrder) ? row.sortOrder : index

    const hasApplyTo = row.applyTo != null
    out.push({
      id,
      width: dims.width,
      height: dims.height,
      unit: dims.unit,
      sortOrder,
      applyTo: hasApplyTo ? parseApplyTo(row.applyTo) : cloneApplyTo(DEFAULT_PRINT_SIZE_APPLY_TO),
      ...(label ? { label } : {}),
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
  const dimensions = new Set<string>()
  for (const s of sizes) {
    if (!s.id.trim()) return 'Each size needs an id.'
    if (ids.has(s.id)) return 'Duplicate size ids are not allowed.'
    ids.add(s.id)
    if (!Number.isFinite(s.width) || s.width <= 0) return 'Each size needs a positive width.'
    if (!Number.isFinite(s.height) || s.height <= 0) return 'Each size needs a positive height.'
    if (s.unit !== 'in' && s.unit !== 'ft') return 'Each size needs a unit (in or ft).'
    const dimKey = sizeDimensionKey(s)
    if (dimensions.has(dimKey)) return 'Duplicate size dimensions are not allowed.'
    dimensions.add(dimKey)
    if (!applyToHasAnySlot(s.applyTo)) {
      return `Select at least one apply-to option for "${formatPrintSizeLabel(s)}".`
    }
  }
  return null
}

export function normalizePrintSizeCatalogForSave(sizes: PrintSizeDefinition[]): PrintSizeDefinition[] {
  return sortPrintSizes(
    sizes.map((s, index) => ({
      id: s.id.trim(),
      width: s.width,
      height: s.height,
      unit: s.unit,
      sortOrder: index,
      applyTo: cloneApplyTo(s.applyTo),
    }))
  )
}

/** Size IDs eligible for a material/frame slot from the catalog (+ legacy extras on the product). */
export function printSizeIdsForSlot(
  catalog: PrintSizeDefinition[],
  material: PrintMaterialKey,
  slot: CatalogApplyToSlot,
  extraKeys: string[] = []
): string[] {
  const ids: string[] = []
  const seen = new Set<string>()

  for (const size of sortPrintSizes(catalog)) {
    if (!sizeAppliesToSlot(size, material, slot)) continue
    if (seen.has(size.id)) continue
    seen.add(size.id)
    ids.push(size.id)
  }

  for (const key of extraKeys) {
    const t = key.trim()
    if (!t) continue
    const id = resolveSizeId(t, catalog)
    if (seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }

  return ids
}

/** @deprecated use printSizeIdsForSlot */
export function printSizeLabelsForSlot(
  catalog: PrintSizeDefinition[],
  material: PrintMaterialKey,
  slot: CatalogApplyToSlot,
  extraLabels: string[] = []
): string[] {
  return printSizeIdsForSlot(catalog, material, slot, extraLabels).map((id) =>
    resolveSizeDisplay(id, catalog)
  )
}

/** Size keys used on a product form's print options / prices. */
export function collectPrintSizeIdsFromForm(printOptions: {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
}): string[] {
  const ids = new Set<string>()
  for (const material of ['canvas', 'paper'] as const) {
    for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
      for (const key of printOptions[material][frame]) {
        const t = String(key || '').trim()
        if (t) ids.add(t)
      }
    }
  }
  return [...ids]
}

/** @deprecated use collectPrintSizeIdsFromForm */
export function collectPrintSizeLabelsFromForm(printOptions: {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
}): string[] {
  return collectPrintSizeIdsFromForm(printOptions)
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

/** Keep product form selections in sync when a catalog size id is renamed or removed. */
export function applyPrintSizeIdChange(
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

/** @deprecated use applyPrintSizeIdChange */
export function applyPrintSizeLabelChange(
  printOptions: PrintOptionsShape,
  printPrices: PrintPricesShape,
  change: { from: string; to: string }
): { printOptions: PrintOptionsShape; printPrices: PrintPricesShape } {
  return applyPrintSizeIdChange(printOptions, printPrices, change)
}

/** Drop product selections that no longer match catalog apply-to rules. */
export function syncFormPrintOptionsWithCatalog(
  printOptions: PrintOptionsShape,
  printPrices: PrintPricesShape,
  catalog: PrintSizeDefinition[]
): { printOptions: PrintOptionsShape; printPrices: PrintPricesShape } {
  const catalogById = new Map(catalog.map((s) => [s.id, s]))

  const nextOptions: PrintOptionsShape = {
    canvas: { fullFrame: [], scrollFrame: [], noFrame: [] },
    paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
  }
  const nextPrices: PrintPricesShape = {
    canvas: { fullFrame: {}, scrollFrame: {}, unframe: {} },
    paper: { fullFrame: {}, unframe: {} },
  }

  const resolveCatalogSize = (key: string): PrintSizeDefinition | undefined => {
    const byId = catalogById.get(key)
    if (byId) return byId
    return findSizeInCatalog(key, catalog)
  }

  for (const slot of ADMIN_PRINT_SLOTS.canvas) {
    nextOptions.canvas[slot.optionsKey] = printOptions.canvas[slot.optionsKey].filter((key) => {
      const cat = resolveCatalogSize(key)
      if (!cat) return true
      return sizeAppliesToSlot(cat, 'canvas', slot.slot)
    })
    for (const key of nextOptions.canvas[slot.optionsKey]) {
      const mapKey = resolveMapKey(key, printPrices.canvas[slot.priceKey], catalog) ?? key
      const price = printPrices.canvas[slot.priceKey][mapKey]
      if (price != null && price !== '') {
        nextPrices.canvas[slot.priceKey][key] = price
      }
    }
  }

  for (const slot of ADMIN_PRINT_SLOTS.paper) {
    nextOptions.paper[slot.optionsKey] = printOptions.paper[slot.optionsKey].filter((key) => {
      const cat = resolveCatalogSize(key)
      if (!cat) return true
      return sizeAppliesToSlot(cat, 'paper', slot.slot)
    })
    for (const key of nextOptions.paper[slot.optionsKey]) {
      const mapKey = resolveMapKey(key, printPrices.paper[slot.priceKey], catalog) ?? key
      const price = printPrices.paper[slot.priceKey][mapKey]
      if (price != null && price !== '') {
        nextPrices.paper[slot.priceKey][key] = price
      }
    }
  }

  return { printOptions: nextOptions, printPrices: nextPrices }
}

/** Remap product printOptions / printPrices from legacy label keys to catalog size IDs. */
export function migratePrintOptionsToSizeIds(
  printOptions: PrintOptionsShape,
  printPrices: PrintPricesShape,
  catalog: PrintSizeDefinition[]
): { printOptions: PrintOptionsShape; printPrices: PrintPricesShape } {
  const remapList = (list: string[]) =>
    list.map((key) => resolveSizeId(key, catalog)).filter(Boolean)

  const remapMap = (map: Record<string, string>) => {
    const out: Record<string, string> = {}
    for (const [key, value] of Object.entries(map)) {
      const id = resolveSizeId(key, catalog)
      out[id] = value
    }
    return out
  }

  return {
    printOptions: {
      canvas: {
        fullFrame: remapList(printOptions.canvas.fullFrame),
        scrollFrame: remapList(printOptions.canvas.scrollFrame),
        noFrame: remapList(printOptions.canvas.noFrame),
      },
      paper: {
        fullFrame: remapList(printOptions.paper.fullFrame),
        scrollFrame: remapList(printOptions.paper.scrollFrame),
        noFrame: remapList(printOptions.paper.noFrame),
      },
    },
    printPrices: {
      canvas: {
        fullFrame: remapMap(printPrices.canvas.fullFrame),
        scrollFrame: remapMap(printPrices.canvas.scrollFrame),
        unframe: remapMap(printPrices.canvas.unframe),
      },
      paper: {
        fullFrame: remapMap(printPrices.paper.fullFrame),
        unframe: remapMap(printPrices.paper.unframe),
      },
    },
  }
}

export function backfillCatalogDimensions(
  sizes: PrintSizeDefinition[]
): PrintSizeDefinition[] {
  return sizes.map((s) => {
    if (s.width > 0 && s.height > 0 && (s.unit === 'in' || s.unit === 'ft')) {
      return s
    }
    const parsed = parsePrintSizeLabel(s.label ?? formatPrintSizeLabel(s))
    if (!parsed) return s
    return { ...s, width: parsed.width, height: parsed.height, unit: parsed.unit }
  })
}

function deterministicSizeId(dims: {
  width: number
  height: number
  unit: PrintSizeUnit
}): string {
  const w = Number.isInteger(dims.width) ? String(dims.width) : String(dims.width).replace('.', '-')
  const h = Number.isInteger(dims.height) ? String(dims.height) : String(dims.height).replace('.', '-')
  return `size-${w}x${h}-${dims.unit}`
}

/** Add catalog entries for legacy label keys found on products. */
export function mergeDiscoveredSizesIntoCatalog(
  catalog: PrintSizeDefinition[],
  keys: string[]
): PrintSizeDefinition[] {
  const out = catalog.map((s) => ({ ...s, applyTo: cloneApplyTo(s.applyTo) }))
  const seenDimensions = new Set(out.map(sizeDimensionKey))
  const seenIds = new Set(out.map((s) => s.id))
  let sortOrder =
    out.length > 0 ? Math.max(...out.map((s) => s.sortOrder), -1) + 1 : 0

  for (const rawKey of keys) {
    const key = normalizePrintSizeLabelInput(rawKey)
    if (!key) continue
    if (findSizeInCatalog(key, out)) continue

    const parsed = parseSizeKey(key)
    if (!parsed) continue

    const dimKey = sizeDimensionKey(parsed)
    if (seenDimensions.has(dimKey)) continue

    let id = deterministicSizeId(parsed)
    while (seenIds.has(id)) {
      id = createPrintSizeId()
    }
    seenIds.add(id)
    seenDimensions.add(dimKey)

    out.push({
      id,
      width: parsed.width,
      height: parsed.height,
      unit: parsed.unit,
      sortOrder: sortOrder++,
      applyTo: cloneApplyTo(DEFAULT_PRINT_SIZE_APPLY_TO),
    })
  }

  return sortPrintSizes(out)
}
