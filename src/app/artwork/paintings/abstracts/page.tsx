import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function AbstractsPage() {
  const products = await loadGalleryProductsForSubcategory('paintings', 'abstracts')

  return (
    <ProductGallery
      title="ABSTRACTS"
      description="Contemporary abstract works exploring form, color, and visual expression"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Original Paintings',
        subcategory: 'Abstracts',
        current: 'Abstracts',
      }}
      baseUrl="/artwork/paintings/abstracts"
    />
  )
}
