import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  resolveStorefrontProductPath,
} from './product-path'

export type PublishedProductPath = {
  id: string
  slug: string
  /** Site-relative canonical path, e.g. /artwork/prints/portraits/dreamer */
  path: string
  updatedAt: string | null
}

const PAGE_SIZE = 500

/**
 * All published products with their canonical storefront path.
 * Shared by the sitemap and the legacy /shop/p/{slug} redirect so both agree with the site.
 */
export async function loadPublishedProductPaths(
  supabase: SupabaseClient
): Promise<PublishedProductPath[]> {
  const lookupRows = await fetchCategoryLookupRows(supabase)
  const byId = buildCategoryById(lookupRows)
  const out: PublishedProductPath[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('products')
      .select('id, slug, updated_at, product_categories ( categories ( id, slug, name ) )')
      .eq('status', 'published')
      .order('slug', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

    if (error) {
      console.error('loadPublishedProductPaths:', error)
      break
    }
    const rows = data ?? []
    for (const row of rows) {
      const cats = enrichLinkedCategories(
        hydrateLinkedCategories(parseLinkedCategories(row.product_categories as unknown), byId),
        byId
      )
      out.push({
        id: row.id as string,
        slug: row.slug as string,
        path: resolveStorefrontProductPath(row.slug as string, cats),
        updatedAt: (row.updated_at as string | null) ?? null,
      })
    }
    if (rows.length < PAGE_SIZE) break
  }

  return out
}

/** Canonical path for a single published slug, or null if it is not published. */
export async function resolvePublishedProductPath(
  supabase: SupabaseClient,
  slug: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from('products')
    .select('slug, product_categories ( categories ( id, slug, name ) )')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  if (error || !data) return null

  const lookupRows = await fetchCategoryLookupRows(supabase)
  const byId = buildCategoryById(lookupRows)
  const cats = enrichLinkedCategories(
    hydrateLinkedCategories(parseLinkedCategories(data.product_categories as unknown), byId),
    byId
  )
  return resolveStorefrontProductPath(data.slug as string, cats)
}
