import { notFound } from 'next/navigation'
import { loadProductForShow } from '@/lib/storefront/load-product-for-show'
import ProductShow from '@/components/product-show'

export async function StorefrontProductPage({
  categorySlug,
  productSlug,
  subcategorySlug,
}: {
  categorySlug: string
  productSlug: string
  /** When set, URL is /artwork/{category}/{sub}/{product} */
  subcategorySlug?: string | null
}) {
  const data = await loadProductForShow(categorySlug, productSlug, subcategorySlug ?? undefined)
  if (!data) notFound()
  return <ProductShow product={data.product} printSizeCatalog={data.printSizeCatalog} breadcrumbPath={data.breadcrumbPath} />
}
