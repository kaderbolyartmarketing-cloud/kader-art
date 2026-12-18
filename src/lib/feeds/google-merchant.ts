/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace).
 *
 * Pure: takes already-loaded products and returns feed items, skipped products and quality
 * warnings. Prints are one DB variant but many purchasable combinations, so each priced
 * combination becomes its own item with a deep-link `link` (see variant-url.ts) that loads the same
 * price. Items for one artwork share `item_group_id`.
 *
 * Item ids come from `buildMerchantItemId`, the same ids used for Meta `content_ids` and the page's
 * structured-data `sku`, so the Google and Meta catalogs and the browser/server events all agree.
 */

import {
  buildVariantUrl,
  describeVariant,
  enumerateVariants,
  variantPanelImageUrl,
  type VariantSelection,
  type VariantSource,
} from '@/lib/products/variant-url'
import type { PrintSizeDefinition } from '@/lib/products/print-sizes'
import { buildMerchantItemId } from '@/lib/products/merchant-id'

export const FEED_BRAND = 'Kader Boly'
const MAX_TITLE = 150
const MAX_DESCRIPTION = 5000
const MAX_ADDITIONAL_IMAGES = 10
/** Descriptions shorter than this are flagged (Merchant Center recommends 500-1000 chars; 150 is a hard "thin" floor). */
export const THIN_DESCRIPTION_CHARS = 150

export type FeedProductInput = {
  slug: string
  sku?: string | null
  title: string
  /** Plain text (HTML already stripped). */
  description: string
  /** Site-relative canonical path. */
  canonicalPath: string
  /** Absolute or site-relative image URLs, main first. */
  images: string[]
  source: VariantSource
  /** Primary DB variant price in cents (used for single-price originals). */
  baseCents: number
  soldOut?: boolean
  /** Primary variant stock; null when unknown. Only meaningful for one-off originals. */
  inventoryQuantity?: number | null
  /** Human category trail, e.g. ["Prints", "Portraits"]. */
  categoryTrail: string[]
  /** Top-level category slug, drives google_product_category. */
  topCategorySlug?: string | null
}

export type FeedItem = {
  id: string
  itemGroupId: string | null
  title: string
  description: string
  link: string
  imageLink: string
  additionalImageLinks: string[]
  availability: 'in_stock' | 'out_of_stock'
  priceCents: number
  currency: string
  productType: string
  googleProductCategory: string
  size?: string
  material?: string
}

export type SkippedProduct = { slug: string; reason: string }

export type FeedBuildResult = {
  items: FeedItem[]
  skipped: SkippedProduct[]
  /** Slugs whose description is under THIN_DESCRIPTION_CHARS. */
  thinDescriptions: string[]
}

/**
 * Text paths from Google's product taxonomy. Verify against Merchant Center diagnostics after the
 * first fetch; unmatched categories are accepted but flagged there.
 */
export function googleProductCategoryFor(topCategorySlug?: string | null): string {
  switch (topCategorySlug) {
    case 'prints':
      return 'Home & Garden > Decor > Artwork > Posters, Prints, & Visual Artwork'
    case 'furniture':
      return 'Furniture'
    default:
      return 'Home & Garden > Decor > Artwork'
  }
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1).trimEnd()}…`
}

function formatPrice(cents: number, currency: string): string {
  return `${(cents / 100).toFixed(2)} ${currency}`
}

function toAbsolute(url: string, siteUrl: string): string {
  if (/^https?:\/\//i.test(url)) return url
  return `${siteUrl}${url.startsWith('/') ? url : `/${url}`}`
}

export function buildFeedItems(
  products: FeedProductInput[],
  options: { siteUrl: string; catalog?: PrintSizeDefinition[]; currency?: string }
): FeedBuildResult {
  const currency = options.currency ?? 'USD'
  const catalog = options.catalog ?? []
  const items: FeedItem[] = []
  const skipped: SkippedProduct[] = []
  const thinDescriptions: string[] = []
  const usedIds = new Set<string>()

  for (const product of products) {
    const images = product.images.filter(Boolean).map((u) => toAbsolute(u, options.siteUrl))
    if (images.length === 0) {
      skipped.push({ slug: product.slug, reason: 'no_image' })
      continue
    }

    const description = product.description.replace(/\s+/g, ' ').trim()
    if (description.length < THIN_DESCRIPTION_CHARS) thinDescriptions.push(product.slug)

    const productType = ['Art', ...product.categoryTrail].join(' > ')
    const googleCategory = googleProductCategoryFor(product.topCategorySlug)
    const variants = enumerateVariants(product.source, catalog)

    type Draft = { selection: VariantSelection; priceCents: number }
    let drafts: Draft[]
    let grouped = true

    if (variants.length > 0) {
      drafts = variants
    } else if (product.source.isPrint) {
      // Prints priced only by the legacy multiplier have no single honest price to advertise.
      skipped.push({ slug: product.slug, reason: 'print_without_explicit_prices' })
      continue
    } else if (product.baseCents > 0) {
      drafts = [{ selection: {}, priceCents: product.baseCents }]
      grouped = false
    } else {
      skipped.push({ slug: product.slug, reason: 'no_price' })
      continue
    }

    const outOfStock =
      Boolean(product.soldOut) ||
      (!product.source.isPrint &&
        product.inventoryQuantity != null &&
        product.inventoryQuantity <= 0)

    for (const draft of drafts) {
      let id: string
      try {
        id = buildMerchantItemId({
          sku: product.sku,
          slug: product.slug,
          isPrint: product.source.isPrint,
          topCategorySlug: product.topCategorySlug,
          selection: draft.selection,
          catalog,
        })
      } catch {
        skipped.push({ slug: product.slug, reason: 'id_too_long' })
        continue
      }
      if (usedIds.has(id)) {
        id = `${id}-${product.slug}`
        if (usedIds.has(id)) continue
      }
      usedIds.add(id)

      const described = describeVariant(product.source, draft.selection, catalog)
      const title = truncate(
        described.label ? `${product.title} - ${described.label}` : product.title,
        MAX_TITLE
      )
      const panelImage = variantPanelImageUrl(product.source, draft.selection)
      const image = panelImage ? toAbsolute(panelImage, options.siteUrl) : images[0]
      const additional = images
        .filter((u) => u !== image)
        .slice(0, MAX_ADDITIONAL_IMAGES)

      items.push({
        id,
        itemGroupId: grouped ? product.slug : null,
        title,
        description: truncate(description || product.title, MAX_DESCRIPTION),
        link: toAbsolute(buildVariantUrl(product.canonicalPath, draft.selection), options.siteUrl),
        imageLink: image,
        additionalImageLinks: additional,
        availability: outOfStock ? 'out_of_stock' : 'in_stock',
        priceCents: draft.priceCents,
        currency,
        productType,
        googleProductCategory: googleCategory,
        ...(described.size ? { size: described.size } : {}),
        ...(described.material ? { material: described.material } : {}),
      })
    }
  }

  return { items, skipped, thinDescriptions }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // strip characters that are illegal in XML 1.0
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
}

function tag(name: string, value: string | undefined): string {
  if (value == null || value === '') return ''
  return `      <g:${name}>${escapeXml(value)}</g:${name}>\n`
}

export function renderFeedXml(
  items: FeedItem[],
  channel: { title: string; link: string; description: string }
): string {
  const body = items
    .map((item) => {
      return (
        '    <item>\n' +
        tag('id', item.id) +
        tag('title', item.title) +
        tag('description', item.description) +
        tag('link', item.link) +
        tag('image_link', item.imageLink) +
        item.additionalImageLinks.map((u) => tag('additional_image_link', u)).join('') +
        tag('availability', item.availability) +
        tag('price', formatPrice(item.priceCents, item.currency)) +
        tag('condition', 'new') +
        tag('brand', FEED_BRAND) +
        tag('identifier_exists', 'no') +
        tag('item_group_id', item.itemGroupId ?? undefined) +
        tag('product_type', item.productType) +
        tag('google_product_category', item.googleProductCategory) +
        tag('size', item.size) +
        tag('material', item.material) +
        '    </item>\n'
      )
    })
    .join('')

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n' +
    '  <channel>\n' +
    `    <title>${escapeXml(channel.title)}</title>\n` +
    `    <link>${escapeXml(channel.link)}</link>\n` +
    `    <description>${escapeXml(channel.description)}</description>\n` +
    body +
    '  </channel>\n' +
    '</rss>\n'
  )
}
