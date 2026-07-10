import { createClient } from '@/lib/supabase/server'
import { loadCategoryPriceRangeLabel, resolveRootCategoryIdForSlug } from '@/lib/storefront/load-gallery-products'

export type SubcategoryHubCard = {
  id: string
  slug: string
  name: string
  description: string
  mainImage: string
  hoverImages: string[]
  /** Min–max across published products in this collection, when available. */
  priceRange?: string | null
}

const IMAGE_POOL = 4

/** When a subcategory has no published product images yet. */
const PRINTS_IMAGE_FALLBACK: Record<string, { mainImage: string; hoverImages: string[] }> = {
  'animal-migrations': {
    mainImage: '/images/animal-migrations.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-2.jpg',
      '/images/prints/animal-migrations-3.jpg',
      '/images/prints/animal-migrations-4.jpg',
    ],
  },
  portraits: {
    mainImage: '/images/people.jpg',
    hoverImages: [
      '/images/prints/portraits-2.jpg',
      '/images/prints/portraits-3.jpg',
      '/images/prints/portraits-4.jpg',
    ],
  },
}

/** Last resort when DB has no child rows (migration not applied). */
const STATIC_PRINTS_HUB: SubcategoryHubCard[] = [
  {
    id: 'animal-migrations',
    slug: 'animal-migrations',
    name: 'Migrations (Red Rock)',
    description: 'Limited edition prints of wildlife compositions',
    ...PRINTS_IMAGE_FALLBACK['animal-migrations'],
  },
  {
    id: 'portraits',
    slug: 'portraits',
    name: 'People',
    description: 'Reproductions of expressive portrait works',
    ...PRINTS_IMAGE_FALLBACK.portraits,
  },
]

export async function collectPublishedImageUrlsForCategory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string,
  max: number
): Promise<string[]> {
  const { data: links } = await supabase.from('product_categories').select('product_id').eq('category_id', categoryId)
  const productIds = [...new Set((links ?? []).map((l) => l.product_id).filter(Boolean))] as string[]
  if (productIds.length === 0) return []

  const { data: products } = await supabase
    .from('products')
    .select(
      `
      id,
      product_images ( file_path, sort_order )
    `
    )
    .in('id', productIds)
    .eq('status', 'published')
    .order('title', { ascending: true })
    .limit(15)

  const urls: string[] = []
  outer: for (const row of products ?? []) {
    const imgs = [...((row.product_images as { file_path: string; sort_order: number | null }[]) || [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    for (const im of imgs) {
      const p = im.file_path?.trim()
      if (p && !urls.includes(p)) {
        urls.push(p)
        if (urls.length >= max) break outer
      }
    }
  }
  return urls
}

/**
 * Child categories under a root (e.g. `prints` → animal-migrations, portraits), with hero images from published products when available.
 */
export async function loadSubcategoryHubCards(parentTopLevelSlug: string): Promise<SubcategoryHubCard[]> {
  const supabase = await createClient()
  const parentId = await resolveRootCategoryIdForSlug(supabase, parentTopLevelSlug)
  if (!parentId) {
    return parentTopLevelSlug === 'prints' ? STATIC_PRINTS_HUB : []
  }

  const { data: children, error } = await supabase
    .from('categories')
    .select('id, slug, name, description')
    .eq('parent_id', parentId)
    .order('name', { ascending: true })

  if (error) {
    if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
      return parentTopLevelSlug === 'prints' ? STATIC_PRINTS_HUB : []
    }
    console.error('loadSubcategoryHub:', error)
    return parentTopLevelSlug === 'prints' ? STATIC_PRINTS_HUB : []
  }

  if (!children?.length) {
    return parentTopLevelSlug === 'prints' ? STATIC_PRINTS_HUB : []
  }

  const out: SubcategoryHubCard[] = []

  for (const c of children) {
    const slug = String(c.slug || '').trim()
    if (!slug) continue
    const urls = await collectPublishedImageUrlsForCategory(supabase, c.id, IMAGE_POOL)
    const fb = PRINTS_IMAGE_FALLBACK[slug]
    const staticCopy = STATIC_PRINTS_HUB.find((s) => s.slug === slug)

    const mainImage = urls[0] ?? fb?.mainImage ?? staticCopy?.mainImage ?? ''
    let hoverImages =
      urls.length > 1
        ? urls.slice(1, IMAGE_POOL)
        : urls.length === 1
          ? [urls[0]]
          : fb?.hoverImages?.length
            ? [...fb.hoverImages]
            : mainImage
              ? [mainImage]
              : []

    if (hoverImages.length === 0 && mainImage) hoverImages = [mainImage]

    const description = String(c.description ?? '').trim() || staticCopy?.description || ''
    const priceRange = await loadCategoryPriceRangeLabel(supabase, c.id)

    const finalMain = mainImage || '/images/animal-migrations.jpg'
    out.push({
      id: slug,
      slug,
      name: String(c.name || slug),
      description,
      mainImage: finalMain,
      hoverImages: hoverImages.length ? hoverImages : [finalMain],
      priceRange,
    })
  }

  return out.length ? out : parentTopLevelSlug === 'prints' ? STATIC_PRINTS_HUB : []
}
