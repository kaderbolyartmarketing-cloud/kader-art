import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function LandscapesPage() {
  const products = await loadGalleryProductsForSubcategory('paintings', 'landscapes')

  return (
    <ProductGallery
      title="LANDSCAPES"
      description="Natural and urban landscapes capturing the beauty of diverse environments"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Original Paintings',
        subcategory: 'Landscapes',
        current: 'Landscapes',
      }}
      baseUrl="/artwork/paintings/landscapes"
    />
  )
}
