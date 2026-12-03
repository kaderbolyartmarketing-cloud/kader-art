import { StorefrontProductPage } from '@/app/artwork/_components/storefront-product-page'
import { buildStorefrontProductMetadata } from '@/lib/storefront/load-product-for-show'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  return buildStorefrontProductMetadata('textiles', slug, 'unframed-textiles')
}

export default async function TextilesUnframedProductPage({ params, searchParams }: Props) {
  const { slug } = await params
  return <StorefrontProductPage categorySlug="textiles" productSlug={slug} subcategorySlug="unframed-textiles" searchParams={searchParams} />
}
