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

const DEFAULT_HUB_IMAGE = '/images/original-artwork.jpg'

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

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

const PAINTINGS_IMAGE_FALLBACK: Record<string, { mainImage: string; hoverImages: string[] }> = {
  'animal-migrations': {
    mainImage: '/images/animal-migrations.jpg',
    hoverImages: ['/images/kader-bg-2.jpg', '/images/kader-bg-3.jpg', '/images/kader-bg-4.jpg'],
  },
  portraits: {
    mainImage: '/images/people.jpg',
    hoverImages: ['/images/kader-bg-3.jpg', '/images/kader-bg-4.jpg', '/images/kader-bg-5.jpg'],
  },
  landscapes: {
    mainImage: '/images/people-animals.jpg',
    hoverImages: ['/images/kader-bg-4.jpg', '/images/kader-bg-5.jpg', '/images/kader-bg-6.jpg'],
  },
  abstracts: {
    mainImage: '/images/abstract.jpg',
    hoverImages: ['/images/kader-bg-5.jpg', '/images/kader-bg-6.jpg', '/images/kader-bg-1.jpg'],
  },
}

const IMAGE_FALLBACK_BY_PARENT: Record<
  string,
  Record<string, { mainImage: string; hoverImages: string[] }>
> = {
  prints: PRINTS_IMAGE_FALLBACK,
  paintings: PAINTINGS_IMAGE_FALLBACK,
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

const STATIC_PAINTINGS_HUB: SubcategoryHubCard[] = [
  {
    id: 'animal-migrations',
    slug: 'animal-migrations',
    name: 'Animal Migrations',
    description: 'Dynamic compositions capturing wildlife movement',
    ...PAINTINGS_IMAGE_FALLBACK['animal-migrations'],
  },
  {
    id: 'portraits',
    slug: 'portraits',
    name: 'People',
    description: 'Expressive human portraits and character studies',
    ...PAINTINGS_IMAGE_FALLBACK.portraits,
  },
  {
    id: 'landscapes',
    slug: 'landscapes',
    name: 'People & Animals',
    description: 'Natural landscapes and environmental themes',
    ...PAINTINGS_IMAGE_FALLBACK.landscapes,
  },
  {
    id: 'abstracts',
    slug: 'abstracts',
    name: 'Abstracts',
    description: 'Abstract compositions and experimental forms',
    ...PAINTINGS_IMAGE_FALLBACK.abstracts,
  },
]

const STATIC_HUB_BY_PARENT: Record<string, SubcategoryHubCard[]> = {
  prints: STATIC_PRINTS_HUB,
  paintings: STATIC_PAINTINGS_HUB,
}

function staticHubForParent(parentTopLevelSlug: string): SubcategoryHubCard[] {
  return STATIC_HUB_BY_PARENT[parentTopLevelSlug] ?? []
}

function imageFallbackFor(parentTopLevelSlug: string, slug: string) {
  return IMAGE_FALLBACK_BY_PARENT[parentTopLevelSlug]?.[slug]
}

function defaultHubImageFor(parentTopLevelSlug: string): string {
  if (parentTopLevelSlug === 'prints') return '/images/animal-migrations.jpg'
  if (parentTopLevelSlug === 'paintings') return '/images/original-artwork.jpg'
  return DEFAULT_HUB_IMAGE
}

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
    .limit(30)

  const urls: string[] = []
  outer: for (const row of shuffle(products ?? [])) {
    const imgs = [...((row.product_images as { file_path: string; sort_order: number | null }[]) || [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    for (const im of imgs) {
      const p = im.file_path?.trim()
      if (p && !urls.includes(p)) {
        urls.push(p)
        if (urls.length >= max * 3) break outer
      }
    }
  }

  return shuffle(urls).slice(0, max)
}

/**
 * Child categories under a root (e.g. `prints` → animal-migrations, portraits), with hero images from published products when available.
 */
export async function loadSubcategoryHubCards(parentTopLevelSlug: string): Promise<SubcategoryHubCard[]> {
  const supabase = await createClient()
  const staticHub = staticHubForParent(parentTopLevelSlug)
  const parentId = await resolveRootCategoryIdForSlug(supabase, parentTopLevelSlug)
  if (!parentId) {
    return staticHub
  }

  const { data: children, error } = await supabase
    .from('categories')
    .select('id, slug, name, description')
    .eq('parent_id', parentId)
    .order('name', { ascending: true })

  if (error) {
    if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
      return staticHub
    }
    console.error('loadSubcategoryHub:', error)
    return staticHub
  }

  if (!children?.length) {
    return staticHub
  }

  const out: SubcategoryHubCard[] = []

  for (const c of children) {
    const slug = String(c.slug || '').trim()
    if (!slug) continue
    const urls = await collectPublishedImageUrlsForCategory(supabase, c.id, IMAGE_POOL)
    const fb = imageFallbackFor(parentTopLevelSlug, slug)
    const staticCopy = staticHub.find((s) => s.slug === slug)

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

    const fallbackMain = defaultHubImageFor(parentTopLevelSlug)
    const finalMain = mainImage || fallbackMain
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

  return out.length ? out : staticHub
}
