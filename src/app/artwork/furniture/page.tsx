import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForCategorySlug } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function FurniturePage() {
  const products = await loadGalleryProductsForCategorySlug('furniture')

  return (
    <ProductGallery
      title="FURNITURE"
      description="Handcrafted furniture pieces that blend artistic vision with functional design"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Furniture',
        subcategory: 'Furniture',
        current: 'Furniture',
      }}
      baseUrl="/artwork/furniture"
    />
  )
}
