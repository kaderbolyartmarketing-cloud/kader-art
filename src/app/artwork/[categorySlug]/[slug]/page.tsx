import type { Metadata } from 'next'
import ProductGallery from '@/components/product-gallery'
import { StorefrontProductPage } from '@/app/artwork/_components/storefront-product-page'
import { createClient } from '@/lib/supabase/server'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'
import { loadChildCategoryMeta } from '@/lib/storefront/load-category-storefront'
import { buildStorefrontProductMetadata } from '@/lib/storefront/load-product-for-show'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ categorySlug: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categorySlug, slug } = await params
  const supabase = await createClient()
  const childMeta = await loadChildCategoryMeta(supabase, categorySlug, slug)
  if (childMeta) {
    return {
      title: `${childMeta.child.name} — ${childMeta.parent.name} — Kader Boly Art`,
      description: childMeta.child.description || `Explore ${childMeta.child.name}`,
    }
  }
  return buildStorefrontProductMetadata(categorySlug, slug)
}

export default async function DynamicCategorySegmentPage({ params, searchParams }: Props) {
  const { categorySlug, slug } = await params
  const supabase = await createClient()
  const childMeta = await loadChildCategoryMeta(supabase, categorySlug, slug)

  if (childMeta) {
    const products = await loadGalleryProductsForSubcategory(categorySlug, slug)
    const { parent, child } = childMeta

    return (
      <ProductGallery
        title={child.name.toUpperCase()}
        description={child.description || `Explore ${child.name}`}
        products={products}
        breadcrumbPath={{
          artwork: 'Artwork',
          category: parent.name,
          subcategory: child.name,
          current: child.name,
        }}
        baseUrl={`/artwork/${categorySlug}/${slug}`}
      />
    )
  }

  return <StorefrontProductPage categorySlug={categorySlug} productSlug={slug} searchParams={searchParams} />
}
