import { createClient } from '@/lib/supabase/server'
import { categories as artworkVisualFallbacks } from '@/app/artwork/artwork-data'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import { collectPublishedImageUrlsForCategory } from '@/lib/storefront/load-subcategory-hub'

export type ArtworkIndexCategory = {
  id: string
  slug: string
  name: string
  description: string
  mainImage: string
  hoverImages: string[]
}

const PREFERRED_ROOT_ORDER = ['paintings', 'prints', 'textiles', 'furniture', 'pottery'] as const

const DEFAULT_MAIN_IMAGE = '/images/original-artwork.jpg'
const DEFAULT_HOVER_IMAGES = [
  '/images/kader-bg-2.jpg',
  '/images/kader-bg-3.jpg',
  '/images/kader-bg-4.jpg',
]

function sortRootCategories(rows: ArtworkIndexCategory[]): ArtworkIndexCategory[] {
  return [...rows].sort((a, b) => {
    const ai = PREFERRED_ROOT_ORDER.indexOf(a.slug as (typeof PREFERRED_ROOT_ORDER)[number])
    const bi = PREFERRED_ROOT_ORDER.indexOf(b.slug as (typeof PREFERRED_ROOT_ORDER)[number])
    const aRank = ai === -1 ? 1000 : ai
    const bRank = bi === -1 ? 1000 : bi
    if (aRank !== bRank) return aRank - bRank
    return a.name.localeCompare(b.name)
  })
}

/**
 * Root categories for `/artwork` — from DB, with CMS + static artwork-data fallbacks for copy/images.
 */
export async function loadArtworkIndexCategories(
  content: Record<string, string> = {}
): Promise<ArtworkIndexCategory[]> {
  const supabase = await createClient()
  const lookupRows = await fetchCategoryLookupRows(supabase)
  const hasHierarchy = lookupRows.some((r) => r.parent_id != null)
  const roots = hasHierarchy ? lookupRows.filter((r) => !r.parent_id) : lookupRows

  const fallbackBySlug = new Map(artworkVisualFallbacks.map((c) => [c.slug, c]))
  const out: ArtworkIndexCategory[] = []

  for (const row of roots) {
    const slug = String(row.slug || '').trim()
    if (!slug) continue

    const fb = fallbackBySlug.get(slug)
    const descriptionKey = `${slug}_description`
    const description =
      content[descriptionKey]?.trim() ||
      fb?.description ||
      ''

    const urls = await collectPublishedImageUrlsForCategory(supabase, row.id, 4)
    const mainImage = urls[0] ?? fb?.mainImage ?? DEFAULT_MAIN_IMAGE
    let hoverImages =
      urls.length > 1
        ? urls.slice(1, 4)
        : fb?.hoverImages?.length
          ? [...fb.hoverImages]
          : urls.length === 1
            ? [urls[0]]
            : [...DEFAULT_HOVER_IMAGES]

    if (hoverImages.length === 0) hoverImages = [mainImage]

    out.push({
      id: slug,
      slug,
      name: String(row.name || fb?.name || slug),
      description,
      mainImage,
      hoverImages,
    })
  }

  return sortRootCategories(out.length > 0 ? out : fallbackCategoriesFromStatic(content))
}

function fallbackCategoriesFromStatic(content: Record<string, string>): ArtworkIndexCategory[] {
  return sortRootCategories(
    artworkVisualFallbacks.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: content[`${c.slug}_description`] || c.description,
      mainImage: c.mainImage,
      hoverImages: c.hoverImages,
    }))
  )
}
