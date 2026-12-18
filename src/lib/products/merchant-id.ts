/**
 * Google Merchant / Meta catalog item id for a product variant.
 *
 * Google rejects ids over 50 characters. Ids that already fit are kept exactly as they are
 * (`buildVariantId`): changing a working id resets the item's history and review status. Only ids
 * over the limit get the compact format agreed with the agency (12/16):
 *
 *   KB-{category}-{artwork}-{finish}-{size}[-p1|-p2]
 *   KB-painting-homme-and-femme-b4e4-csf-24.5x70.5     (the diptych pair)
 *   KB-painting-homme-and-femme-b4e4-csf-24.5x70.5-p1  (a single panel)
 *
 * These ids are permanent. The feed, the page's structured-data `sku` and Meta `content_ids` all
 * come from here, and `merchant-id.test.ts` freezes every current id so a change fails CI.
 */

import { buildVariantId, type VariantSelection } from '@/lib/products/variant-url'
import { findSizeInCatalog, parsePrintSizeId, type PrintSizeDefinition } from '@/lib/products/print-sizes'

export const MERCHANT_ID_MAX_LENGTH = 50
const ARTWORK_MAX_LENGTH = 20
/** Artwork names over the limit keep their SKU code: the first 15 characters, then `-code`. */
const ARTWORK_TRUNCATED_LENGTH = 15

const CATEGORY_BY_TOP_SLUG: Record<string, string> = {
  prints: 'print',
  paintings: 'painting',
  'bronze-necklaces': 'bronze',
  furniture: 'furn',
  'painted-books': 'pbook',
  pottery: 'pottery',
  textiles: 'textile',
}

const FINISH_CODES: Record<string, Record<string, string>> = {
  canvas: { fullFrame: 'cff', scrollFrame: 'csf', noFrame: 'cnf' },
  paper: { fullFrame: 'pff', noFrame: 'pnf' },
}

const SKU_PREFIX = /^KB-(PRINT|ORIGINAL)-/i

/** The product facts an id depends on; shared by the feed, structured data and the product page. */
export type MerchantIdBase = {
  sku?: string | null
  slug: string
  isPrint?: boolean
  /** Top-level category of the product's canonical path (`primaryTopCategorySlug`). */
  topCategorySlug?: string | null
}

export type MerchantIdInput = MerchantIdBase & {
  selection: VariantSelection
  /** Print size catalog, to turn opaque size ids (`size-6f5e9c6d`) into dimensions. */
  catalog?: PrintSizeDefinition[]
}

function token(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Short, stable base36 code (FNV-1a) for names or panels that carry no code of their own. */
function shortCode(value: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36).padStart(4, '0').slice(-4)
}

/**
 * The SKU's prefix is the artwork's real type (the feed's 117 `KB-ORIGINAL` rows are paintings
 * even though they are listed under Prints), so it wins over the product's category.
 */
function categoryCode(input: MerchantIdInput): string {
  const prefix = input.sku?.trim().match(SKU_PREFIX)?.[1]?.toUpperCase()
  if (prefix === 'ORIGINAL') return 'painting'
  if (prefix === 'PRINT' || input.isPrint) return 'print'
  return CATEGORY_BY_TOP_SLUG[input.topCategorySlug ?? ''] ?? 'painting'
}

function artworkCode(input: MerchantIdInput): string {
  const sku = input.sku?.trim()
  const name = token(sku ? sku.replace(SKU_PREFIX, '') : input.slug)
  if (name.length <= ARTWORK_MAX_LENGTH) return name

  const coded = name.match(/^(.*)-([a-z0-9]{4})$/)
  const base = coded ? coded[1] : name
  const code = coded ? coded[2] : shortCode(name)
  return `${base.slice(0, ARTWORK_TRUNCATED_LENGTH).replace(/-+$/, '')}-${code}`
}

function formatDimension(n: number): string {
  return String(Number(n.toFixed(2)))
}

function sizeCode(size: string, catalog: PrintSizeDefinition[]): string {
  const dims = findSizeInCatalog(size, catalog) ?? parsePrintSizeId(size)
  if (!dims) return token(size).replace(/^size-/, '').replace(/-in$/, '')
  const w = formatDimension(dims.width)
  const h = formatDimension(dims.height)
  return dims.unit === 'ft' ? `${w}ftx${h}ft` : `${w}x${h}`
}

function panelCode(panel: string): string {
  const numbered = panel.trim().toLowerCase().match(/^panel-(\d+)$/)
  return `p${numbered ? numbered[1] : shortCode(panel.trim())}`
}

function compactId(input: MerchantIdInput): string {
  const { selection } = input
  const parts = ['KB', categoryCode(input), artworkCode(input)]

  const finish = selection.material && selection.frame
    ? FINISH_CODES[selection.material]?.[selection.frame]
    : undefined
  if (finish) parts.push(finish)
  if (selection.size) parts.push(sizeCode(selection.size, input.catalog ?? []))

  // The full set (pair) is the plain id; only single panels get a suffix.
  if (selection.edition === 'individual' && selection.panel) parts.push(panelCode(selection.panel))

  return parts.filter(Boolean).join('-')
}

export function buildMerchantItemId(input: MerchantIdInput): string {
  const baseId = input.sku?.trim() || input.slug
  const legacy = buildVariantId(baseId, input.selection)
  if (legacy.length <= MERCHANT_ID_MAX_LENGTH) return legacy

  const id = compactId(input)
  if (id.length > MERCHANT_ID_MAX_LENGTH) {
    throw new Error(`Merchant id over ${MERCHANT_ID_MAX_LENGTH} characters for ${input.slug}: ${id}`)
  }
  return id
}
