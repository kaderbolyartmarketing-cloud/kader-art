import {
  printPriceRangeCents,
  type PrintPricePayload,
} from '@/lib/products/print-pricing'
import { printBundlePriceRangeCents, type PrintBundleConfig } from '@/lib/products/print-bundle'
import {
  originalBundlePriceRangeCents,
  type OriginalBundleConfig,
} from '@/lib/products/original-bundle'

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
}

/**
 * schema.org Product for the storefront page. A complete variant selection yields a single Offer
 * priced for that variant on the variant URL; otherwise a range becomes an AggregateOffer on the
 * canonical URL. Social-shopping and Google crawlers read this instead of scraping the DOM.
 */
export function buildProductJsonLd(input: ProductJsonLdInput): Record<string, unknown> {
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
