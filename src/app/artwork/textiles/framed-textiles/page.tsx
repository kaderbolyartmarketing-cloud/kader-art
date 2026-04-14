import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function FramedTextilesPage() {
  const products = await loadGalleryProductsForSubcategory('textiles', 'framed-textiles')

  return (
    <ProductGallery
      title="FRAMED TEXTILES"
      description="Curated textiles professionally framed for ready display"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Textiles',
        subcategory: 'Framed Textiles',
        current: 'Framed Textiles',
      }}
      baseUrl="/artwork/textiles/framed-textiles"
    />
  )
}
