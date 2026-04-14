import { StorefrontProductPage } from '@/app/artwork/_components/storefront-product-page'
import { buildStorefrontProductMetadata } from '@/lib/storefront/load-product-for-show'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  return buildStorefrontProductMetadata('textiles', slug, 'framed-textiles')
}

export default async function TextilesFramedProductPage({ params }: Props) {
  const { slug } = await params
  return <StorefrontProductPage categorySlug="textiles" productSlug={slug} subcategorySlug="framed-textiles" />
}
