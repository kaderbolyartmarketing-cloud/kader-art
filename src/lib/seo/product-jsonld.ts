import {
  printPriceRangeCents,
  type PrintPricePayload,
} from '@/lib/products/print-pricing'
import { printBundlePriceRangeCents, type PrintBundleConfig } from '@/lib/products/print-bundle'
import {
  originalBundlePriceRangeCents,
  type OriginalBundleConfig,
} from '@/lib/products/original-bundle'

import {
  buildVariantUrl,
  describeVariant,
  enumerateVariants,
  variantPanelImageUrl,
  type VariantSource,
} from '@/lib/products/variant-url'
import type { PrintSizeDefinition } from '@/lib/products/print-sizes'
import { buildMerchantItemId, type MerchantIdBase } from '@/lib/products/merchant-id'

export const SCHEMA_BRAND_NAME = 'Kader Boly'

export type CentsRange = { min: number; max: number }

/** Price range across every configured option, falling back to the single DB variant price. */
export function productPriceRangeCents(args: {
  isPrint?: boolean
  printPrices?: PrintPricePayload
  printBundle?: PrintBundleConfig
  originalBundle?: OriginalBundleConfig
  variantPriceCents?: number | null
}): CentsRange | null {
  let range: CentsRange | null = null
  if (args.isPrint) {
    range =
      (args.printBundle?.enabled ? printBundlePriceRangeCents(args.printBundle) : null) ??
      printPriceRangeCents(args.printPrices)
  } else if (args.originalBundle?.enabled) {
    range = originalBundlePriceRangeCents(args.originalBundle)
  }
  if (range) return range
  const v = args.variantPriceCents ?? 0
  return v > 0 ? { min: v, max: v } : null
}

function dollars(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** One purchasable combination, advertised as its own `Product` + `Offer` inside a ProductGroup. */
export type ProductJsonLdVariant = {
  /** Stable id shared with the Merchant feed and Meta `content_ids` (`buildMerchantItemId`). */
  sku: string
  /** Absolute variant deep link: canonical URL plus the selection query. */
  url: string
  priceCents: number
  /** Human readable variant description, e.g. "Canvas, Full Frame, 24 x 36 in". */
  label: string
  size?: string
  material?: string
  /** Extra distinguishing attributes schema.org has no first-class property for (frame, edition, panel). */
  attributes?: Array<{ name: string; value: string }>
  /** Absolute image URL when the variant has its own (an individual panel). */
  image?: string
}

export type ProductJsonLdInput = {
  name: string
  description: string
  /** Absolute image URLs, main image first. */
  images: string[]
  sku?: string | null
  /** Absolute canonical URL of the product (base slug URL). */
  canonicalUrl: string
  /** Absolute URL of the page being rendered (includes variant query when present). */
  pageUrl: string
  soldOut?: boolean
  /** Price range across all options (used when no single variant is selected). */
  priceRange: CentsRange | null
  /** Explicit price of the selected variant; null/undefined when no complete selection. */
  variantPriceCents?: number | null
  /** Human readable variant description, e.g. "Canvas, Full Frame, 24 x 36 in". */
  variantLabel?: string | null
  category?: string | null
  currency?: string
  /** Parent id for a ProductGroup (the catalog id: sku, falling back to the slug). */
  productGroupId?: string | null
  /**
   * Every priced combination. With more than one, the page is marked up as a ProductGroup so each
   * variant carries its own price and URL, which is what Merchant Center matches feed rows against.
   */
  variants?: ProductJsonLdVariant[]
}

const SCHEMA_VARIES_BY_SIZE = 'https://schema.org/size'
const SCHEMA_VARIES_BY_MATERIAL = 'https://schema.org/material'

function distinctCount(values: Array<string | undefined>): number {
  return new Set(values.filter(Boolean)).size
}

/**
 * schema.org ProductGroup (Google's product-variant markup). The group carries the shared
 * properties; every variant is a nested Product with its own sku, price and variant URL. A range
 * (AggregateOffer) deliberately does not appear: it lists no individual prices, so Google cannot
 * match a Merchant Center feed row to a price on the page.
 *
 * The markup is identical on the canonical URL and on every variant URL, as Google requires for
 * single-page variants. The page can still show "From $X" to shoppers.
 */
function buildProductGroupJsonLd(
  input: ProductJsonLdInput,
  variants: ProductJsonLdVariant[]
): Record<string, unknown> {
  const currency = input.currency ?? 'USD'
  const availability = input.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'

  // Google only supports a fixed set of variesBy terms; frame/edition/panel are not among them,
  // so they are described in each variant's name, sku and additionalProperty instead. Material is
  // listed whenever variants carry one: frame choices are sold as material finishes (canvas full
  // frame, scroll frame, ...), so it is the closest supported term even with a single material.
  const variesBy = [
    ...(distinctCount(variants.map((v) => v.size)) > 1 ? [SCHEMA_VARIES_BY_SIZE] : []),
    ...(distinctCount(variants.map((v) => v.material)) > 0 ? [SCHEMA_VARIES_BY_MATERIAL] : []),
  ]

  return {
    '@context': 'https://schema.org',
    '@type': 'ProductGroup',
    name: input.name,
    description: input.description,
    url: input.canonicalUrl,
    brand: { '@type': 'Brand', name: SCHEMA_BRAND_NAME },
    ...(input.images.length ? { image: input.images } : {}),
    ...(input.category ? { category: input.category } : {}),
    productGroupID: input.productGroupId || input.sku || input.canonicalUrl,
    ...(variesBy.length ? { variesBy } : {}),
    hasVariant: variants.map((variant) => ({
      '@type': 'Product',
      sku: variant.sku,
      name: variant.label ? `${input.name} - ${variant.label}` : input.name,
      image: variant.image ? [variant.image, ...input.images] : input.images,
      ...(variant.size ? { size: variant.size } : {}),
      ...(variant.material ? { material: variant.material } : {}),
      ...(variant.attributes?.length
        ? {
            additionalProperty: variant.attributes.map((attribute) => ({
              '@type': 'PropertyValue',
              name: attribute.name,
              value: attribute.value,
            })),
          }
        : {}),
      offers: {
        '@type': 'Offer',
        url: variant.url,
        price: dollars(variant.priceCents),
        priceCurrency: currency,
        availability,
        itemCondition: 'https://schema.org/NewCondition',
      },
    })),
  }
}

/**
 * schema.org markup for the storefront page.
 *  - Several priced variants: a ProductGroup with one Offer per variant (see above).
 *  - Otherwise a plain Product: a complete variant selection yields a single Offer on the variant
 *    URL, and a lone price yields an Offer on the canonical URL.
 * Social-shopping and Google crawlers read this instead of scraping the DOM.
 */
export function buildProductJsonLd(input: ProductJsonLdInput): Record<string, unknown> {
  if (input.variants && input.variants.length > 1) {
    return buildProductGroupJsonLd(input, input.variants)
  }

  const currency = input.currency ?? 'USD'
  const availability = input.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'
  const hasVariant = typeof input.variantPriceCents === 'number' && input.variantPriceCents > 0

  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: hasVariant && input.variantLabel ? `${input.name} - ${input.variantLabel}` : input.name,
    description: input.description,
    url: hasVariant ? input.pageUrl : input.canonicalUrl,
    brand: { '@type': 'Brand', name: SCHEMA_BRAND_NAME },
    ...(input.images.length ? { image: input.images } : {}),
    ...(input.sku ? { sku: input.sku } : {}),
    ...(input.category ? { category: input.category } : {}),
  }

  if (hasVariant) {
    base.offers = {
      '@type': 'Offer',
      url: input.pageUrl,
      price: dollars(input.variantPriceCents as number),
      priceCurrency: currency,
      availability,
      itemCondition: 'https://schema.org/NewCondition',
    }
    return base
  }

  const range = input.priceRange
  if (!range) return base

  if (range.min === range.max) {
    base.offers = {
      '@type': 'Offer',
      url: input.canonicalUrl,
      price: dollars(range.min),
      priceCurrency: currency,
      availability,
      itemCondition: 'https://schema.org/NewCondition',
    }
  } else {
    base.offers = {
      '@type': 'AggregateOffer',
      url: input.canonicalUrl,
      lowPrice: dollars(range.min),
      highPrice: dollars(range.max),
      priceCurrency: currency,
      availability,
      itemCondition: 'https://schema.org/NewCondition',
    }
  }
  return base
}

/**
 * Map a product's priced combinations to ProductGroup variants. Uses the same enumeration, ids and
 * URLs as the Merchant feed, so a feed row and a page variant always agree on id, link and price.
 */
export function buildJsonLdVariants(args: {
  source: VariantSource
  catalog: PrintSizeDefinition[]
  /** Same product facts the feed passes to `buildMerchantItemId`. */
  merchant: MerchantIdBase
  /** Site-relative canonical path. */
  canonicalPath: string
  toAbsolute: (pathOrUrl: string) => string
}): ProductJsonLdVariant[] {
  return enumerateVariants(args.source, args.catalog).map(({ selection, priceCents }) => {
    const described = describeVariant(args.source, selection, args.catalog)
    const panelImage = variantPanelImageUrl(args.source, selection)
    const attributes = [
      described.frame ? { name: 'Frame', value: described.frame } : null,
      described.edition ? { name: 'Edition', value: described.edition } : null,
      described.panel ? { name: 'Panel', value: described.panel } : null,
    ].filter((entry): entry is { name: string; value: string } => entry !== null)

    return {
      sku: buildMerchantItemId({ ...args.merchant, selection, catalog: args.catalog }),
      url: args.toAbsolute(buildVariantUrl(args.canonicalPath, selection)),
      priceCents,
      label: described.label,
      ...(described.size ? { size: described.size } : {}),
      ...(described.material ? { material: described.material } : {}),
      ...(attributes.length ? { attributes } : {}),
      ...(panelImage ? { image: args.toAbsolute(panelImage) } : {}),
    }
  })
}
