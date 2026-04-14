import ProductGallery from '@/components/product-gallery'
import { loadGalleryProductsForSubcategory } from '@/lib/storefront/load-gallery-products'

export const dynamic = 'force-dynamic'

export default async function PrintsAnimalMigrationsPage() {
  const products = await loadGalleryProductsForSubcategory('prints', 'animal-migrations')

  return (
    <ProductGallery
      title="ANIMAL MIGRATIONS PRINTS"
      description="Limited edition prints capturing the movement and patterns of wildlife migration"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Prints',
        subcategory: 'Animal Migrations',
        current: 'Animal Migrations',
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  )
}
