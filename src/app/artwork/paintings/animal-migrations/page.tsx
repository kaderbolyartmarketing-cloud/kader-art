import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function AnimalMigrationsPage() {
  const products = await loadGalleryProductsForSubcategory('paintings', 'animal-migrations')

  return (
    <ProductGallery
      title="ANIMAL MIGRATIONS"
      description="Dynamic compositions capturing the movement and patterns of wildlife migration"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Original Paintings',
        subcategory: 'Animal Migrations',
        current: 'Animal Migrations',
      }}
      baseUrl="/artwork/paintings/animal-migrations"
    />
  )
}
