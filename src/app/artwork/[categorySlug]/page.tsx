import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ProductGallery from '@/components/product-gallery'
import CategoryHubClient from '@/app/artwork/_components/category-hub-client'
import { createClient } from '@/lib/supabase/server'
import { loadGalleryProductsForCategorySlug } from '@/lib/storefront/load-gallery-products'
import { loadSubcategoryHubCards } from '@/lib/storefront/load-subcategory-hub'
import {
  loadRootCategoryMeta,
  rootCategoryHasChildren,
} from '@/lib/storefront/load-category-storefront'
import { ARTWORK_CATEGORY_LABELS } from '@/lib/storefront/load-product-labels'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ categorySlug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categorySlug } = await params
  const supabase = await createClient()
  const meta = await loadRootCategoryMeta(supabase, categorySlug)
  if (!meta) return { title: 'Artwork — Kader Boly Art' }
  return {
    title: `${meta.name} — Kader Boly Art`,
    description: meta.description || `Explore ${meta.name} by Kader Boly`,
  }
}

export default async function DynamicCategoryPage({ params }: Props) {
  const { categorySlug } = await params
  const supabase = await createClient()
  const meta = await loadRootCategoryMeta(supabase, categorySlug)
  if (!meta) notFound()

  const hasChildren = await rootCategoryHasChildren(supabase, categorySlug)
  if (hasChildren) {
    const subcategories = await loadSubcategoryHubCards(categorySlug)
    if (subcategories.length === 0) notFound()

    const title = (ARTWORK_CATEGORY_LABELS[categorySlug] || meta.name).toUpperCase()
    const description =
      meta.description ||
      (categorySlug === 'prints'
        ? 'Discover our collection of limited edition prints and reproductions'
        : `Explore the ${meta.name} collection`)

    return (
      <CategoryHubClient
        parentSlug={categorySlug}
        parentName={meta.name}
        title={title}
        description={description}
        subcategories={subcategories}
      />
    )
  }

  const products = await loadGalleryProductsForCategorySlug(categorySlug)

  return (
    <ProductGallery
      title={(ARTWORK_CATEGORY_LABELS[categorySlug] || meta.name).toUpperCase()}
      description={meta.description || `Explore works in ${meta.name}`}
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: meta.name,
        subcategory: meta.name,
        current: meta.name,
      }}
      baseUrl={`/artwork/${categorySlug}`}
    />
  )
}
