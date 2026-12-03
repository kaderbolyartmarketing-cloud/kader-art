/**
 * Meta catalog-aligned product identifiers for Pixel + Conversions API events.
 *
 * `contentId` is the same id the Merchant/Meta feed publishes for a variant
 * (see `buildVariantId`), so events match catalog items for dynamic ads and attribution.
 * Product pages (no variant chosen yet) use the feed `item_group_id` with
 * `content_type: 'product_group'`, per Meta's guidance for variant catalogs.
 */

export type CommerceLine = {
  /** Feed-aligned variant id captured when the item was added to the cart. */
  contentId?: string | null
  variantSku?: string | null
  productId?: string | null
  id?: string | null
  price?: number | string | null
  quantity?: number | string | null
}

export type FacebookContents = {
  content_ids: string[]
  contents: { id: string; quantity: number; item_price: number }[]
  content_type: 'product'
  num_items: number
}

/** Best available catalog id for a line, newest-first fallbacks for legacy carts. */
export function resolveContentId(line: CommerceLine): string | null {
  for (const candidate of [line.contentId, line.variantSku, line.productId, line.id]) {
    const v = typeof candidate === 'string' ? candidate.trim() : ''
    if (v) return v
  }
  return null
}

function toNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'string' ? Number(value) : (value as number)
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback
}

/** `content_ids`, `contents` and `num_items` for cart/checkout/purchase events. Null when no line has an id. */
export function buildFacebookContents(lines: CommerceLine[]): FacebookContents | null {
  const contents: FacebookContents['contents'] = []
  for (const line of lines) {
    const id = resolveContentId(line)
    if (!id) continue
    const quantity = Math.max(1, Math.round(toNumber(line.quantity, 1)))
    contents.push({ id, quantity, item_price: toNumber(line.price, 0) })
  }
  if (contents.length === 0) return null
  return {
    content_ids: contents.map((c) => c.id),
    contents,
    content_type: 'product',
    num_items: contents.reduce((sum, c) => sum + c.quantity, 0),
  }
}

/** Parse a cart snapshot that may arrive as a JSON string or array. */
export function parseCommerceLines(raw: unknown): CommerceLine[] {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return []
    }
  }
  return Array.isArray(value) ? (value as CommerceLine[]) : []
}
