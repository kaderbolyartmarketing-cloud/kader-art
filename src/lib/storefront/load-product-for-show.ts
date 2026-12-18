import { createClient } from '@/lib/supabase/server'
import type { Product } from '@/components/product-show'
import type { Metadata } from 'next'
import { ARTWORK_CATEGORY_LABELS } from './load-product-labels'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  primaryTopCategorySlug,
  resolveStorefrontProductPath,
  type LinkedCategory,
} from './product-path'
import { absoluteUrl } from '@/lib/site-url'
import { metadataToPrintPricePayload, resolveGalleryPriceLabel } from '@/lib/products/print-pricing'
import { metadataToPrintBundle, printBundlePriceRangeCents } from '@/lib/products/print-bundle'
import {
  metadataToOriginalBundle,
  originalBundlePriceRangeCents,
  parseProductSoldOut,
} from '@/lib/products/original-bundle'
import { parsePrintFrameOrder, parsePrintMockupDisplaySizes, parsePrintMockupPlacement, sanitizePrintMockupBackgroundUrl } from '@/lib/products/print-options-availability'
import { fetchPublicPrintSizeCatalog } from '@/lib/supabase/print-size-catalog'
import type { PrintSizeDefinition } from '@/lib/products/print-sizes'

export { ARTWORK_CATEGORY_LABELS } from './load-product-labels'

/** Strip tags but keep paragraph / line breaks for storefront description display. */
export function stripHtmlPreserveParagraphs(html: string): string {
  return html
    .replace(/\r\n/g, '\n')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|h[1-6]|li|tr)\s*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function formatPriceDetail(amountCents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountCents / 100)
}

type PrintOptions = NonNullable<Product['printOptions']>

export function metadataToPrintOptions(metadata: unknown): PrintOptions | undefined {
  if (!metadata || typeof metadata !== 'object' || metadata === null) return undefined
  const po = (metadata as { printOptions?: unknown }).printOptions
  if (!po || typeof po !== 'object') return undefined
  const canvas = (po as { canvas?: Record<string, string[]> }).canvas
  const paper = (po as { paper?: Record<string, string[]> }).paper
  if (!canvas || !paper) return undefined
  const keys = ['fullFrame', 'scrollFrame'] as const
  const empty = { fullFrame: [] as string[], scrollFrame: [] as string[], noFrame: [] as string[] }
  const out: PrintOptions = {
    canvas: { ...empty },
    paper: { ...empty },
  }
  for (const k of keys) {
    if (Array.isArray(canvas[k])) out.canvas[k] = canvas[k] as string[]
  }
  const canvasNoFrame = Array.isArray(canvas.noFrame) ? (canvas.noFrame as string[]) : []
  out.canvas.noFrame = canvasNoFrame
  if (Array.isArray(paper.fullFrame)) out.paper.fullFrame = paper.fullFrame as string[]
  const paperNoFrame = Array.isArray(paper.noFrame) ? (paper.noFrame as string[]) : []
  const legacyPaperScroll = Array.isArray(paper.scrollFrame) ? (paper.scrollFrame as string[]) : []
  out.paper.noFrame =
    paperNoFrame.length > 0 ? paperNoFrame : legacyPaperScroll.length > 0 ? legacyPaperScroll : []
  return out
}

export interface StorefrontProductPayload {
  product: Product
  printSizeCatalog: PrintSizeDefinition[]
  /** Deterministic canonical path (same one the sitemap and Merchant feed use), no query string. */
  canonicalPath: string
  breadcrumbPath: {
    artwork: string
    category: string
    categorySlug: string
    subcategory?: string
    subcategorySlug?: string
    current: string
  }
}

/**
 * URL: /artwork/{topLevel}/{productSlug} or /artwork/{topLevel}/{sub}/{productSlug}
 * When subcategorySlug is set, product must be linked to that child category under topLevelSlug.
 */
function pathMatchesProduct(cats: LinkedCategory[], topLevelSlug: string, subcategorySlug?: string | null): boolean {
  if (subcategorySlug) {
    return cats.some((c) => c.slug === subcategorySlug && c.parent?.slug === topLevelSlug)
  }
  return (
    cats.some((c) => c.slug === topLevelSlug && !c.parent_id) ||
    cats.some((c) => c.parent?.slug === topLevelSlug)
  )
}

function breadcrumbFromCategories(cats: LinkedCategory[], topLevelSlug: string): {
  category: string
  categorySlug: string
  subcategory?: string
  subcategorySlug?: string
} {
  const topRoot = cats.find((c) => c.slug === topLevelSlug && !c.parent_id)
  const topLabel = topRoot?.name || ARTWORK_CATEGORY_LABELS[topLevelSlug] || topLevelSlug
  const childUnderTop = cats.find((c) => c.parent?.slug === topLevelSlug)

  if (childUnderTop?.parent) {
    return {
      category: topLabel,
      categorySlug: topLevelSlug,
      subcategory: childUnderTop.name,
      subcategorySlug: childUnderTop.slug,
    }
  }

  return {
    category: topLabel,
    categorySlug: topLevelSlug,
  }
}

export async function loadProductForShow(
  topLevelSlug: string,
  productSlug: string,
  subcategorySlug?: string | null
): Promise<StorefrontProductPayload | null> {
  const supabase = await createClient()

  const [lookupRows, printSizeCatalog, { data: row, error }] = await Promise.all([
    fetchCategoryLookupRows(supabase),
    fetchPublicPrintSizeCatalog(),
    supabase
      .from('products')
      .select(
        `
      id,
      slug,
      title,
      description,
      status,
      dimensions,
      medium,
      year,
      is_print,
      metadata,
      product_categories (
        categories (
          id,
          slug,
          name
        )
      ),
      product_images (
        file_path,
        alt,
        sort_order
      ),
      variants (
        id,
        sku,
        option1,
        option2,
        option3,
        created_at,
        prices (
          amount_cents,
          currency,
          compare_at_cents
        ),
        inventory (
          quantity
        )
      )
    `
      )
      .eq('slug', productSlug)
      .eq('status', 'published')
      .maybeSingle(),
  ])

  if (error || !row) return null

  const categoryById = buildCategoryById(lookupRows)
  const categories = enrichLinkedCategories(
    hydrateLinkedCategories(parseLinkedCategories(row.product_categories as unknown), categoryById),
    categoryById
  )

  if (!pathMatchesProduct(categories, topLevelSlug, subcategorySlug)) return null

  const crumb = breadcrumbFromCategories(categories, topLevelSlug)

  const images = [...((row.product_images as { file_path: string; alt: string | null; sort_order: number | null }[]) || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )
  const paths = images.map((i) => i.file_path).filter(Boolean)
  if (paths.length === 0) return null

  const mainImage = paths[0]
  const hoverImages = paths.length > 1 ? paths.slice(1) : []

  const variants = [...((row.variants as {
    id: string
    sku: string
    created_at: string
    prices: { amount_cents: number }[] | null
  }[]) || [])].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const primary = variants[0]
  const amountCents = primary?.prices?.[0]?.amount_cents ?? 0

  const description = stripHtmlPreserveParagraphs((row.description as string) || '')

  const printOptions = row.is_print ? metadataToPrintOptions(row.metadata) : undefined
  const printPrices = row.is_print ? metadataToPrintPricePayload(row.metadata) : undefined
  const printBundle = row.is_print ? metadataToPrintBundle(row.metadata) : undefined
  const originalBundle = !row.is_print ? metadataToOriginalBundle(row.metadata) : undefined
  const soldOut = !row.is_print && parseProductSoldOut(row.metadata)
  const priceStr =
    resolveGalleryPriceLabel({
      isPrint: Boolean(row.is_print),
      variantCents: amountCents,
      printPrices,
      printBundleRange: printBundle ? printBundlePriceRangeCents(printBundle) : null,
      originalBundleRange: originalBundle ? originalBundlePriceRangeCents(originalBundle) : null,
    }) || formatPriceDetail(amountCents)

  const printFrameOrder = row.is_print ? parsePrintFrameOrder(row.metadata) : undefined
  const printMockupDisplaySizes = row.is_print
    ? parsePrintMockupDisplaySizes(
        row.metadata && typeof row.metadata === 'object'
          ? (row.metadata as { printMockupDisplaySizes?: unknown }).printMockupDisplaySizes
          : undefined
      )
    : undefined
  const printMockupPlacement = row.is_print
    ? parsePrintMockupPlacement(
        row.metadata && typeof row.metadata === 'object'
          ? (row.metadata as { printMockupPlacement?: unknown }).printMockupPlacement
          : undefined
      )
    : undefined
  const printMockupBackgroundUrl = row.is_print
    ? sanitizePrintMockupBackgroundUrl(
        row.metadata && typeof row.metadata === 'object'
          ? (row.metadata as { printMockupBackgroundUrl?: unknown }).printMockupBackgroundUrl
          : undefined
      )
    : undefined

  const productForShow: Product = {
    id: row.id as string,
    name: row.title as string,
    price: priceStr,
    mainImage,
    hoverImages,
    dimensions: (row.dimensions as string) || '',
    medium: (row.medium as string) || '',
    year: (row.year as string) || '',
    description: description || ' ',
    isPrint: Boolean(row.is_print),
    printOptions,
    printPrices,
    printBundle,
    printFrameOrder,
    printMockupDisplaySizes,
    printMockupPlacement,
    printMockupBackgroundUrl,
    originalBundle,
    soldOut,
    variantPriceCents: amountCents,
    slug: row.slug as string,
    // Same base id the Merchant feed uses (`sku || slug`) so events and catalog items match.
    catalogId: (primary?.sku || '').trim() || (row.slug as string),
    catalogTopCategorySlug: primaryTopCategorySlug(categories),
    dbProductId: row.id as string,
    dbVariantId: primary?.id,
    variantSku: primary?.sku,
  }

  return {
    product: productForShow,
    printSizeCatalog,
    canonicalPath: resolveStorefrontProductPath(row.slug as string, categories),
    breadcrumbPath: {
      artwork: 'Artwork',
      category: crumb.category,
      categorySlug: crumb.categorySlug,
      subcategory: crumb.subcategory,
      subcategorySlug: crumb.subcategorySlug,
      current: row.title as string,
    },
  }
}

export async function buildStorefrontProductMetadata(
  topLevelSlug: string,
  productSlug: string,
  subcategorySlug?: string | null
): Promise<Metadata> {
  const data = await loadProductForShow(topLevelSlug, productSlug, subcategorySlug)
  if (!data) {
    return { title: 'Product not found' }
  }
  const desc = data.product.description.replace(/\s+/g, ' ').trim()
  const description = desc.length > 160 ? `${desc.slice(0, 157)}…` : desc
  const title = `${data.product.name} | Kader Boly Art`
  const canonical = absoluteUrl(data.canonicalPath)
  const image = data.product.mainImage ? absoluteUrl(data.product.mainImage) : undefined
  return {
    title,
    description,
    // Variant deep links (?material=&size=…) all canonicalize to the base slug URL.
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Kader Boly Art',
      type: 'website',
      ...(image ? { images: [{ url: image, alt: data.product.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  }
}
