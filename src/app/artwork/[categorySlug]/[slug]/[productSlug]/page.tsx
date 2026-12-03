import { StorefrontProductPage } from '@/app/artwork/_components/storefront-product-page'
import { buildStorefrontProductMetadata } from '@/lib/storefront/load-product-for-show'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ categorySlug: string; slug: string; productSlug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props) {
  const { categorySlug, slug: subcategorySlug, productSlug } = await params
  return buildStorefrontProductMetadata(categorySlug, productSlug, subcategorySlug)
}

export default async function DynamicSubcategoryProductPage({ params, searchParams }: Props) {
  const { categorySlug, slug: subcategorySlug, productSlug } = await params
  return (
    <StorefrontProductPage
      categorySlug={categorySlug}
      productSlug={productSlug}
      subcategorySlug={subcategorySlug}
      searchParams={searchParams}
    />
  )
}
