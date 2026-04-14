import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function PrintsPortraitsPage() {
  const products = await loadGalleryProductsForSubcategory('prints', 'portraits')

  return (
    <ProductGallery
      title="PORTRAITS PRINTS"
      description="Limited edition prints of expressive human portraits capturing emotion and identity"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Prints',
        subcategory: 'Portraits',
        current: 'Portraits',
      }}
      baseUrl="/artwork/prints/portraits"
    />
  )
}
