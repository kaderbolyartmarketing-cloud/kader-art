import { notFound } from 'next/navigation'
import { loadProductForShow } from '@/lib/storefront/load-product-for-show'
import ProductShow from '@/components/product-show'
import JsonLd from '@/components/json-ld'
import {
  buildVariantUrl,
  describeVariant,
  parseVariantParams,
  resolveVariantSelection,
  type VariantSource,
} from '@/lib/products/variant-url'
import {
  buildJsonLdVariants,
  buildProductJsonLd,
  productPriceRangeCents,
} from '@/lib/seo/product-jsonld'
import { absoluteUrl } from '@/lib/site-url'

export type StorefrontSearchParams = Promise<Record<string, string | string[] | undefined>>

export async function StorefrontProductPage({
  categorySlug,
  productSlug,
  subcategorySlug,
  searchParams,
}: {
  categorySlug: string
  productSlug: string
  /** When set, URL is /artwork/{category}/{sub}/{product} */
  subcategorySlug?: string | null
  /** Variant deep link: ?material=&frame=&size=&edition=&panel= */
  searchParams?: StorefrontSearchParams
}) {
  const data = await loadProductForShow(categorySlug, productSlug, subcategorySlug ?? undefined)
  if (!data) notFound()

  const { product, printSizeCatalog, canonicalPath } = data

  const source: VariantSource = {
    isPrint: product.isPrint,
    printOptions: product.printOptions,
    printPrices: product.printPrices,
    printBundle: product.printBundle,
    printFrameOrder: product.printFrameOrder,
    originalBundle: product.originalBundle,
  }

  const requested = parseVariantParams((searchParams ? await searchParams : undefined) ?? null)
  const variant = resolveVariantSelection(source, requested, printSizeCatalog)

  const canonicalUrl = absoluteUrl(canonicalPath)
  const pageUrl = variant.complete
    ? absoluteUrl(buildVariantUrl(canonicalPath, variant.selection))
    : canonicalUrl

  // Same base id the Merchant feed uses (`sku || slug`), so page variants and feed rows share ids.
  const catalogId = product.catalogId || productSlug

  const productJsonLd = buildProductJsonLd({
    name: product.name,
    description: product.description.replace(/\s+/g, ' ').trim(),
    images: [product.mainImage, ...product.hoverImages].filter(Boolean).map(absoluteUrl),
    sku: product.variantSku,
    canonicalUrl,
    pageUrl,
    soldOut: product.soldOut,
    priceRange: productPriceRangeCents({
      isPrint: product.isPrint,
      printPrices: product.printPrices,
      printBundle: product.printBundle,
      originalBundle: product.originalBundle,
      variantPriceCents: product.variantPriceCents,
    }),
    productGroupId: catalogId,
    variants: buildJsonLdVariants({
      source,
      catalog: printSizeCatalog,
      merchant: {
        sku: product.variantSku,
        slug: product.slug || productSlug,
        isPrint: product.isPrint,
        topCategorySlug: product.catalogTopCategorySlug,
      },
      canonicalPath,
      toAbsolute: absoluteUrl,
    }),
    variantPriceCents: variant.complete ? variant.priceCents : null,
    variantLabel: variant.complete
      ? describeVariant(source, variant.selection, printSizeCatalog).label
      : null,
    category: data.breadcrumbPath.category,
  })

  return (
    <>
      <JsonLd data={productJsonLd} />
      <ProductShow
        product={product}
        printSizeCatalog={printSizeCatalog}
        breadcrumbPath={data.breadcrumbPath}
        initialSelection={variant.selection}
      />
    </>
  )
}
