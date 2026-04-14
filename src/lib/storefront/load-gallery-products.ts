import { createClient } from '@/lib/supabase/server'
import type { GalleryProduct } from '@/lib/storefront/gallery-product'

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function formatPrice(amountCents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amountCents / 100)
}

export async function resolveRootCategoryIdForSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  slug: string
): Promise<string | null> {
  const { data, error } = await supabase.from('categories').select('id, parent_id').eq('slug', slug)

  if (error) {
    if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
      const { data: rows } = await supabase.from('categories').select('id').eq('slug', slug).limit(1)
      return rows?.[0]?.id ?? null
    }
    console.error('load-gallery-products: categories', error)
    return null
  }

  if (!data?.length) return null
  const root = data.find((r) => r.parent_id == null)
  return (root ?? data[0]).id
}

/**
 * Sub-collection row, e.g. `animal-migrations` whose parent is `paintings`.
 */
export async function resolveChildCategoryId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  parentTopLevelSlug: string,
  childSlug: string
): Promise<string | null> {
  const parentId = await resolveRootCategoryIdForSlug(supabase, parentTopLevelSlug)
  if (!parentId) return null

  const { data, error } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', childSlug)
    .eq('parent_id', parentId)
    .limit(1)

  if (error) {
    if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
      const { data: rows } = await supabase.from('categories').select('id').eq('slug', childSlug).limit(1)
      return rows?.[0]?.id ?? null
    }
    console.error('load-gallery-products: child category', error)
    return null
  }

  return data?.[0]?.id ?? null
}

async function loadGalleryProductsForCategoryId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string
): Promise<GalleryProduct[]> {
  const { data: links, error: linkError } = await supabase
    .from('product_categories')
    .select('product_id')
    .eq('category_id', categoryId)

  if (linkError) {
    console.error('load-gallery-products: product_categories', linkError)
    return []
  }

  const productIds = [...new Set((links ?? []).map((l) => l.product_id).filter(Boolean))] as string[]
  if (productIds.length === 0) return []

  const { data: rows, error } = await supabase
    .from('products')
    .select(
      `
      id,
      slug,
      title,
      description,
      dimensions,
      medium,
      year,
      product_images ( file_path, alt, sort_order ),
      variants (
        id,
        created_at,
        prices ( amount_cents )
      )
    `
    )
    .in('id', productIds)
    .eq('status', 'published')
    .order('title', { ascending: true })

  if (error) {
    console.error('load-gallery-products: products', error)
    return []
  }

  const out: GalleryProduct[] = []

  for (const row of rows ?? []) {
    const images = [...((row.product_images as { file_path: string; sort_order: number | null }[]) || [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    const paths = images.map((i) => i.file_path).filter(Boolean)
    const mainImage = paths[0] ?? ''
    if (!mainImage) continue

    const hoverImages = paths.length > 1 ? paths.slice(1) : [mainImage]

    const variants = [...((row.variants as { created_at: string; prices: { amount_cents: number }[] | null }[]) || [])].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    const cents = variants[0]?.prices?.[0]?.amount_cents ?? 0

    const slug = String(row.slug || '').trim()
    if (!slug) continue

    const desc = stripHtml(String(row.description || ''))

    out.push({
      id: slug,
      slug,
      name: String(row.title || slug),
      price: formatPrice(cents),
      mainImage,
      hoverImages,
      dimensions: String(row.dimensions || ''),
      medium: String(row.medium || ''),
      year: String(row.year || ''),
      description: desc.length > 280 ? `${desc.slice(0, 277)}…` : desc,
    })
  }

  return out
}

/**
 * Published products linked to a top-level category (e.g. `furniture`), for gallery grids.
 */
export async function loadGalleryProductsForCategorySlug(topLevelSlug: string): Promise<GalleryProduct[]> {
  const supabase = await createClient()
  const categoryId = await resolveRootCategoryIdForSlug(supabase, topLevelSlug)
  if (!categoryId) return []
  return loadGalleryProductsForCategoryId(supabase, categoryId)
}

/**
 * Published products linked to a sub-collection (`childSlug` under `parentTopLevelSlug`, e.g. animal-migrations under paintings).
 */
export async function loadGalleryProductsForSubcategory(
  parentTopLevelSlug: string,
  childSlug: string
): Promise<GalleryProduct[]> {
  const supabase = await createClient()
  const categoryId = await resolveChildCategoryId(supabase, parentTopLevelSlug, childSlug)
  if (!categoryId) return []
  return loadGalleryProductsForCategoryId(supabase, categoryId)
}
