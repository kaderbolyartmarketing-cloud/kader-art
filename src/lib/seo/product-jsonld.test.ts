import { describe, expect, it } from 'vitest'
import { buildProductJsonLd, productPriceRangeCents } from './product-jsonld'
import { emptyPrintPricePayload } from '@/lib/products/print-pricing'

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
