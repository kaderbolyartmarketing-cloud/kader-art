import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function UnframedTextilesPage() {
  const products = await loadGalleryProductsForSubcategory('textiles', 'unframed-textiles')

  return (
    <ProductGallery
      title="UNFRAMED TEXTILES"
      description="Raw textiles and mudcloths ready for custom presentation"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Textiles',
        subcategory: 'Unframed Textiles',
        current: 'Unframed Textiles',
      }}
      baseUrl="/artwork/textiles/unframed-textiles"
    />
  )
}
