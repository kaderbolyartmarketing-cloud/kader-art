import { StorefrontProductPage } from '@/app/artwork/_components/storefront-product-page'
import { buildStorefrontProductMetadata } from '@/lib/storefront/load-product-for-show'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  return buildStorefrontProductMetadata('paintings', slug, 'portraits')
}

export default async function PaintingsPortraitsProductPage({ params, searchParams }: Props) {
  const { slug } = await params
  return <StorefrontProductPage categorySlug="paintings" productSlug={slug} subcategorySlug="portraits" searchParams={searchParams} />
}
