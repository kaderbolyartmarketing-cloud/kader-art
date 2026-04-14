import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForCategorySlug } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function PotteryPage() {
  const products = await loadGalleryProductsForCategorySlug('pottery')

  return (
    <ProductGallery
      title="POTTERY"
      description="Handcrafted ceramic and pottery pieces exploring form, function, and artistic expression"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Pottery',
        subcategory: 'Pottery',
        current: 'Pottery',
      }}
      baseUrl="/artwork/pottery"
    />
  )
}
