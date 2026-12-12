import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import { fetchPublicPrintSizeCatalog } from '@/lib/supabase/print-size-catalog'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  resolveStorefrontProductPath,
  type LinkedCategory,
} from '@/lib/storefront/product-path'
import {
  metadataToOriginalBundle,
  parseProductSoldOut,
} from '@/lib/products/original-bundle'
import { metadataToPrintBundle } from '@/lib/products/print-bundle'
import { parsePrintFrameOrder } from '@/lib/products/print-options-availability'
import { metadataToPrintPricePayload } from '@/lib/products/print-pricing'
import { metadataToPrintOptions, stripHtmlPreserveParagraphs } from '@/lib/storefront/load-product-for-show'
import type { PrintSizeDefinition } from '@/lib/products/print-sizes'
import type { FeedProductInput } from './google-merchant'

const PAGE_SIZE = 200

const PRODUCT_SELECT = `
  id,
  slug,
  title,
  description,
  is_print,
  metadata,
  product_categories ( categories ( id, slug, name ) ),
  product_images ( file_path, sort_order ),
  variants (
    sku,
    created_at,
    prices ( amount_cents ),
    inventory ( quantity )
  )
`

function categoryTrail(cats: LinkedCategory[]): { trail: string[]; top: string | null } {
  const child = cats
    .filter((c) => c.parent_id && c.parent?.slug)
    .sort((a, b) => a.slug.localeCompare(b.slug))[0]
  if (child?.parent) return { trail: [child.parent.name, child.name], top: child.parent.slug }
  const root = cats.filter((c) => !c.parent_id).sort((a, b) => a.slug.localeCompare(b.slug))[0]
  return root ? { trail: [root.name], top: root.slug } : { trail: [], top: null }
}

/** Every published product shaped for the Merchant feed, plus the print size catalog. */
export async function loadFeedProducts(
  supabase: SupabaseClient
): Promise<{ products: FeedProductInput[]; catalog: PrintSizeDefinition[] }> {
  const [lookupRows, catalog] = await Promise.all([
    fetchCategoryLookupRows(supabase),
    fetchPublicPrintSizeCatalog(),
  ])
  const byId = buildCategoryById(lookupRows)
  const products: FeedProductInput[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('status', 'published')
      .order('slug', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw new Error(`feed product query failed: ${error.message}`)
    const rows = data ?? []

    for (const row of rows) {
      const cats = enrichLinkedCategories(
        hydrateLinkedCategories(parseLinkedCategories(row.product_categories as unknown), byId),
        byId
      )
      const { trail, top } = categoryTrail(cats)
      const isPrint = Boolean(row.is_print)

      const images = [
        ...((row.product_images as { file_path: string; sort_order: number | null }[]) || []),
      ]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((i) => i.file_path)
        .filter(Boolean)

      // Same "primary variant" rule as the product page (oldest variant).
      const variants = [
        ...((row.variants as {
          sku: string | null
          created_at: string
          prices: { amount_cents: number }[] | null
          inventory: unknown
        }[]) || []),
      ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      const primary = variants[0]

      products.push({
        slug: row.slug as string,
        sku: primary?.sku ?? null,
        title: row.title as string,
        description: stripHtmlPreserveParagraphs((row.description as string) || ''),
        canonicalPath: resolveStorefrontProductPath(row.slug as string, cats),
        images,
        source: {
          isPrint,
          printOptions: isPrint ? metadataToPrintOptions(row.metadata) : undefined,
          printPrices: isPrint ? metadataToPrintPricePayload(row.metadata) : undefined,
          printBundle: isPrint ? metadataToPrintBundle(row.metadata) : undefined,
          printFrameOrder: isPrint ? parsePrintFrameOrder(row.metadata) : undefined,
          originalBundle: !isPrint ? metadataToOriginalBundle(row.metadata) : undefined,
        },
        baseCents: primary?.prices?.[0]?.amount_cents ?? 0,
        soldOut: !isPrint && parseProductSoldOut(row.metadata),
        inventoryQuantity: getVariantInventory(primary?.inventory)?.quantity ?? null,
        categoryTrail: trail,
        topCategorySlug: top,
      })
    }

    if (rows.length < PAGE_SIZE) break
  }

  return { products, catalog }
}
