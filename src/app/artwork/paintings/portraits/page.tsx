import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function PortraitsPage() {
  const products = await loadGalleryProductsForSubcategory('paintings', 'portraits')

  return (
    <ProductGallery
      title="PORTRAITS"
      description="Expressive human portraits capturing emotion, character, and identity"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Original Paintings',
        subcategory: 'Portraits',
        current: 'Portraits',
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  )
}
