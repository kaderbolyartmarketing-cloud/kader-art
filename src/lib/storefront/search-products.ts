import { createClient } from '@/lib/supabase/server'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  resolveStorefrontProductPath,
} from '@/lib/storefront/product-path'

export type ProductSearchResult = {
  id: string
  title: string
  slug: string
  href: string
  imageUrl: string
}

const MIN_QUERY_LENGTH = 2
const DEFAULT_LIMIT = 8

/**
 * Published products whose title matches `q` (case-insensitive substring).
 * Skips products without an image. Builds storefront hrefs from linked categories.
 */
export async function searchPublishedProductsByTitle(
  q: string,
  limit = DEFAULT_LIMIT
): Promise<ProductSearchResult[]> {
  const trimmed = q.trim()
  if (trimmed.length < MIN_QUERY_LENGTH) return []

  // Escape LIKE wildcards so user input is treated as a literal substring.
  const pattern = `%${trimmed.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')}%`

  const supabase = await createClient()
  const safeLimit = Math.min(Math.max(1, limit), 24)

  const [lookupRows, { data: rows, error }] = await Promise.all([
    fetchCategoryLookupRows(supabase),
    supabase
      .from('products')
      .select(
        `
        id,
        slug,
        title,
        product_categories (
          categories (
            id,
            slug,
            name
          )
        ),
        product_images (
          file_path,
          sort_order
        )
      `
      )
      .eq('status', 'published')
      .ilike('title', pattern)
      .order('title', { ascending: true })
      .limit(safeLimit * 2),
  ])

  if (error) {
    console.error('searchPublishedProductsByTitle:', error)
    return []
  }

  const categoryById = buildCategoryById(lookupRows)
  const out: ProductSearchResult[] = []

  for (const row of rows ?? []) {
    const slug = String(row.slug || '').trim()
    const title = String(row.title || '').trim()
    if (!slug || !title) continue

    const images = [
      ...((row.product_images as { file_path: string; sort_order: number | null }[]) || []),
    ].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    const imageUrl = images[0]?.file_path?.trim()
    if (!imageUrl) continue

    const cats = enrichLinkedCategories(
      hydrateLinkedCategories(parseLinkedCategories(row.product_categories as unknown), categoryById),
      categoryById
    )
    const href = resolveStorefrontProductPath(slug, cats)

    out.push({
      id: String(row.id),
      title,
      slug,
      href,
      imageUrl,
    })

    if (out.length >= safeLimit) break
  }

  return out
}
