/**
 * Global print size catalog (stored in site_settings.print_size_catalog).
 * Product metadata uses size `label` strings in printOptions / printPrices keys.
 */

export const PRINT_SIZE_CATALOG_SETTING_KEY = 'print_size_catalog'

export type PrintSizeDefinition = {
  id: string
  label: string
  sortOrder: number
}

export const DEFAULT_PRINT_SIZE_CATALOG: PrintSizeDefinition[] = [
  { id: 'xs', label: 'XS (24" x 36")', sortOrder: 0 },
  { id: 'small', label: 'Small (36" x 48")', sortOrder: 1 },
  { id: 'medium', label: 'Medium (48" x 60")', sortOrder: 2 },
  { id: 'large', label: 'Large (40" x 60")', sortOrder: 3 },
  { id: 'xl', label: 'XL (43" x 79")', sortOrder: 4 },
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

export function sortPrintSizes(sizes: PrintSizeDefinition[]): PrintSizeDefinition[] {
  return [...sizes].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
}

export function parsePrintSizeCatalog(raw: unknown): PrintSizeDefinition[] {
  if (!raw) return [...DEFAULT_PRINT_SIZE_CATALOG]

  let parsed: unknown = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return [...DEFAULT_PRINT_SIZE_CATALOG]
    }
  }

  if (!Array.isArray(parsed)) return [...DEFAULT_PRINT_SIZE_CATALOG]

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

    out.push({ id, label, sortOrder })
  })

  return out.length > 0 ? sortPrintSizes(out) : [...DEFAULT_PRINT_SIZE_CATALOG]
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
  }
  return null
}

export function normalizePrintSizeCatalogForSave(sizes: PrintSizeDefinition[]): PrintSizeDefinition[] {
  return sortPrintSizes(
    sizes.map((s, index) => ({
      id: s.id.trim(),
      label: s.label.trim(),
      sortOrder: index,
    }))
  )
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

/** Include product-specific labels not in the global catalog (legacy / one-off sizes). */
export function mergePrintSizeCatalog(
  catalog: PrintSizeDefinition[],
  extraLabels: string[]
): PrintSizeDefinition[] {
  const byLabel = new Map(catalog.map((s) => [s.label.toLowerCase(), s]))
  const merged = [...catalog]
  let nextOrder = Math.max(-1, ...catalog.map((s) => s.sortOrder)) + 1

  for (const label of extraLabels) {
    const t = label.trim()
    if (!t || byLabel.has(t.toLowerCase())) continue
    const entry: PrintSizeDefinition = {
      id: `legacy-${slugFromLabel(t) || 'size'}-${merged.length}`,
      label: t,
      sortOrder: nextOrder++,
    }
    byLabel.set(t.toLowerCase(), entry)
    merged.push(entry)
  }

  return sortPrintSizes(merged)
}

export function printSizeLabels(catalog: PrintSizeDefinition[]): string[] {
  return sortPrintSizes(catalog)
    .map((s) => s.label.trim())
    .filter(Boolean)
}

type PrintOptionsShape = {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
  paper: { fullFrame: string[]; scrollFrame: string[]; noFrame: string[] }
}

type PrintPricesShape = {
  canvas: { fullFrame: Record<string, string>; scrollFrame: Record<string, string> }
  paper: { fullFrame: Record<string, string>; scrollFrame: Record<string, string> }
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
    },
    paper: {
      fullFrame: remapPriceMap(printPrices.paper.fullFrame, from, to),
      scrollFrame: remapPriceMap(printPrices.paper.scrollFrame, from, to),
    },
  }

  return { printOptions: nextOptions, printPrices: nextPrices }
}
