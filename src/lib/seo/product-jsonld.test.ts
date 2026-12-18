import { describe, expect, it } from 'vitest'
import {
  buildJsonLdVariants,
  buildProductJsonLd,
  productPriceRangeCents,
  type ProductJsonLdVariant,
} from './product-jsonld'
import { emptyPrintPricePayload } from '@/lib/products/print-pricing'
import { emptyPrintOptionsShape, type PrintBundleConfig } from '@/lib/products/print-bundle'
import type { VariantSource } from '@/lib/products/variant-url'
import { buildFeedItems } from '@/lib/feeds/google-merchant'

const base = {
  name: 'Dreamer',
  description: 'A print',
  images: ['https://x.test/a.jpg'],
  sku: 'SQ1',
  canonicalUrl: 'https://www.kaderboly.art/artwork/prints/dreamer',
  pageUrl: 'https://www.kaderboly.art/artwork/prints/dreamer',
}

describe('productPriceRangeCents', () => {
  it('uses configured print prices when present', () => {
    const pp = emptyPrintPricePayload()
    pp.canvas.noFrame = { a: 20000, b: 35000 }
    expect(productPriceRangeCents({ isPrint: true, printPrices: pp, variantPriceCents: 100 })).toEqual({
      min: 20000,
      max: 35000,
    })
  })

  it('falls back to the single variant price, and null when there is none', () => {
    expect(productPriceRangeCents({ isPrint: false, variantPriceCents: 450000 })).toEqual({
      min: 450000,
      max: 450000,
    })
    expect(productPriceRangeCents({ isPrint: false, variantPriceCents: 0 })).toBeNull()
  })
})

describe('buildProductJsonLd', () => {
  it('emits a single Offer for a one-price product', () => {
    const ld = buildProductJsonLd({ ...base, priceRange: { min: 450000, max: 450000 } })
    expect(ld['@type']).toBe('Product')
    expect(ld.offers).toMatchObject({
      '@type': 'Offer',
      price: '4500.00',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: base.canonicalUrl,
    })
  })

  it('emits an AggregateOffer for a price range', () => {
    const ld = buildProductJsonLd({ ...base, priceRange: { min: 8000, max: 60000 } })
    expect(ld.offers).toMatchObject({
      '@type': 'AggregateOffer',
      lowPrice: '80.00',
      highPrice: '600.00',
    })
  })

  it('emits a variant Offer on the variant URL when a complete selection exists', () => {
    const pageUrl = `${base.canonicalUrl}?material=canvas&frame=fullFrame&size=24x36`
    const ld = buildProductJsonLd({
      ...base,
      pageUrl,
      priceRange: { min: 8000, max: 60000 },
      variantPriceCents: 45000,
      variantLabel: 'Canvas, Full Frame, 24 x 36',
    })
    expect(ld.name).toBe('Dreamer - Canvas, Full Frame, 24 x 36')
    expect(ld.url).toBe(pageUrl)
    expect(ld.offers).toMatchObject({ '@type': 'Offer', price: '450.00', url: pageUrl })
  })

  it('marks sold-out products OutOfStock and omits offers without a price', () => {
    const sold = buildProductJsonLd({ ...base, soldOut: true, priceRange: { min: 100, max: 100 } })
    expect(sold.offers).toMatchObject({ availability: 'https://schema.org/OutOfStock' })
    const none = buildProductJsonLd({ ...base, priceRange: null })
    expect(none.offers).toBeUndefined()
  })
})

function plainPrintSource(): VariantSource {
  const printOptions = emptyPrintOptionsShape()
  printOptions.canvas.fullFrame = ['24x36', '30x40']
  printOptions.canvas.noFrame = ['24x36']
  printOptions.paper.noFrame = ['12x18']
  const printPrices = emptyPrintPricePayload()
  printPrices.canvas.fullFrame = { '24x36': 45000, '30x40': 60000 }
  printPrices.canvas.noFrame = { '24x36': 30000 }
  printPrices.paper.noFrame = { '12x18': 19500 }
  return { isPrint: true, printOptions, printPrices }
}

const SITE = 'https://www.kaderboly.art'
const toAbsolute = (path: string) => (/^https?:/.test(path) ? path : `${SITE}${path}`)

function variantsFor(source: VariantSource, sku = 'DREAM-1'): ProductJsonLdVariant[] {
  return buildJsonLdVariants({
    source,
    catalog: [],
    merchant: { sku, slug: 'dreamer', isPrint: true, topCategorySlug: 'prints' },
    canonicalPath: '/artwork/prints/dreamer',
    toAbsolute,
  })
}

describe('buildProductJsonLd as a ProductGroup', () => {
  const source = plainPrintSource()
  const variants = variantsFor(source)
  const input = {
    ...base,
    productGroupId: 'DREAM-1',
    priceRange: { min: 19500, max: 60000 },
    variants,
  }

  it('marks the page up as a ProductGroup with one Offer per variant', () => {
    const ld = buildProductJsonLd(input) as Record<string, unknown> & {
      hasVariant: Array<{ sku: string; name: string; offers: Record<string, unknown> }>
    }
    expect(ld['@type']).toBe('ProductGroup')
    expect(ld.productGroupID).toBe('DREAM-1')
    expect(ld.url).toBe(base.canonicalUrl)
    expect(ld.hasVariant).toHaveLength(4)
    expect(new Set(ld.hasVariant.map((v) => v.sku)).size).toBe(4)
    for (const variant of ld.hasVariant) {
      expect(variant.offers['@type']).toBe('Offer')
      expect(variant.name).toMatch(/^Dreamer - /)
    }
  })

  it('never emits an AggregateOffer for a product with variants', () => {
    expect(JSON.stringify(buildProductJsonLd(input))).not.toContain('AggregateOffer')
  })

  it('gives each variant its own price and variant URL', () => {
    const ld = buildProductJsonLd(input) as {
      hasVariant: Array<{ offers: { price: string; url: string } }>
    }
    const byUrl = Object.fromEntries(ld.hasVariant.map((v) => [v.offers.url, v.offers.price]))
    expect(byUrl[`${base.canonicalUrl}?material=canvas&frame=fullFrame&size=24x36`]).toBe('450.00')
    expect(byUrl[`${base.canonicalUrl}?material=paper&frame=noFrame&size=12x18`]).toBe('195.00')
  })

  it('declares only supported variesBy terms: size when it varies, material whenever variants carry one', () => {
    const ld = buildProductJsonLd(input) as { variesBy?: string[] }
    expect(ld.variesBy).toEqual(['https://schema.org/size', 'https://schema.org/material'])

    const frameOnly = buildProductJsonLd({
      ...input,
      variants: [
        { sku: 'a', url: `${base.canonicalUrl}?frame=noFrame`, priceCents: 100, label: 'No Frame', size: '24 x 36 in', material: 'Canvas' },
        { sku: 'b', url: `${base.canonicalUrl}?frame=fullFrame`, priceCents: 200, label: 'Full Frame', size: '24 x 36 in', material: 'Canvas' },
      ],
    }) as { variesBy?: string[] }
    expect(frameOnly.variesBy).toEqual(['https://schema.org/material'])

    const noMaterial = buildProductJsonLd({
      ...input,
      variants: [
        { sku: 'a', url: `${base.canonicalUrl}?edition=set`, priceCents: 100, label: 'Set' },
        { sku: 'b', url: `${base.canonicalUrl}?edition=individual`, priceCents: 50, label: 'Single' },
      ],
    }) as { variesBy?: string[] }
    expect(noMaterial.variesBy).toBeUndefined()
  })

  it('is identical on the canonical URL and on a variant URL', () => {
    const variantPage = buildProductJsonLd({
      ...input,
      pageUrl: `${base.canonicalUrl}?material=paper&frame=noFrame&size=12x18`,
      variantPriceCents: 19500,
      variantLabel: 'Paper, No Frame, 12 x 18 in',
    })
    expect(variantPage).toEqual(buildProductJsonLd(input))
  })

  it('marks every variant OutOfStock when the product is sold out', () => {
    const ld = buildProductJsonLd({ ...input, soldOut: true }) as {
      hasVariant: Array<{ offers: { availability: string } }>
    }
    expect(ld.hasVariant.every((v) => v.offers.availability === 'https://schema.org/OutOfStock')).toBe(true)
  })

  it('falls back to a plain Product when there is only one variant', () => {
    const ld = buildProductJsonLd({ ...input, variants: variants.slice(0, 1) })
    expect(ld['@type']).toBe('Product')
  })
})

describe('buildJsonLdVariants', () => {
  it('agrees with the Merchant feed on id, link and price for every variant', () => {
    const source = plainPrintSource()
    const feed = buildFeedItems(
      [
        {
          slug: 'dreamer',
          sku: 'DREAM-1',
          title: 'Dreamer',
          description: 'x'.repeat(200),
          canonicalPath: '/artwork/prints/dreamer',
          images: ['/img/a.jpg'],
          source,
          baseCents: 0,
          categoryTrail: ['Prints'],
          topCategorySlug: 'prints',
        },
      ],
      { siteUrl: SITE }
    ).items
    const fromFeed = feed.map((i) => [i.id, i.link, i.priceCents]).sort()
    const fromJsonLd = variantsFor(source)
      .map((v) => [v.sku, v.url, v.priceCents])
      .sort()
    expect(fromJsonLd).toEqual(fromFeed)
  })

  it('agrees with the Merchant feed on rebuilt ids for skus too long for Google', () => {
    const source = plainPrintSource()
    const sku = 'KB-PRINT-MIGRATION-PRINTED-IN-BURKINA-N3YA'
    const feedIds = buildFeedItems(
      [
        {
          slug: 'dreamer',
          sku,
          title: 'Dreamer',
          description: 'x'.repeat(200),
          canonicalPath: '/artwork/prints/dreamer',
          images: ['/img/a.jpg'],
          source,
          baseCents: 0,
          categoryTrail: ['Prints'],
          topCategorySlug: 'prints',
        },
      ],
      { siteUrl: SITE }
    ).items.map((i) => i.id)
    const skus = variantsFor(source, sku).map((v) => v.sku)
    expect(skus.sort()).toEqual(feedIds.sort())
    expect(skus).toContain('KB-print-migration-print-n3ya-cff-24x36')
    expect(skus.every((id) => id.length <= 50)).toBe(true)
  })

  it('describes frame, edition and panel, and uses the panel image when there is one', () => {
    const options = emptyPrintOptionsShape()
    options.canvas.noFrame = ['24x36']
    const prices = emptyPrintPricePayload()
    prices.canvas.noFrame = { '24x36': 28000 }
    const printBundle: PrintBundleConfig = {
      enabled: true,
      panels: [{ id: 'left', label: 'Left', sortOrder: 0, imageUrl: 'https://cdn.test/left.jpg' }],
      pair: { allowedFrames: ['noFrame'], printOptions: options, printPrices: prices },
      individual: { allowedFrames: ['noFrame'], printOptions: options, printPrices: prices },
    }
    const variants = variantsFor({ isPrint: true, printBundle })
    const individual = variants.find((v) => v.url.includes('edition=individual'))
    expect(individual?.image).toBe('https://cdn.test/left.jpg')
    expect(individual?.attributes?.map((a) => a.name)).toEqual(
      expect.arrayContaining(['Frame', 'Edition', 'Panel'])
    )
    const pair = variants.find((v) => v.url.includes('edition=pair'))
    expect(pair?.image).toBeUndefined()
  })
})
