import { describe, expect, it } from 'vitest'
import {
  buildFeedItems,
  escapeXml,
  renderFeedXml,
  THIN_DESCRIPTION_CHARS,
  type FeedProductInput,
} from './google-merchant'
import { emptyPrintPricePayload } from '@/lib/products/print-pricing'
import { emptyPrintOptionsShape } from '@/lib/products/print-bundle'

const SITE = 'https://www.kaderboly.art'
const LONG = 'x'.repeat(THIN_DESCRIPTION_CHARS + 10)

function printProduct(overrides: Partial<FeedProductInput> = {}): FeedProductInput {
  const printOptions = emptyPrintOptionsShape()
  printOptions.canvas.fullFrame = ['24x36']
  printOptions.paper.noFrame = ['12x18']
  const printPrices = emptyPrintPricePayload()
  printPrices.canvas.fullFrame = { '24x36': 45000 }
  printPrices.paper.noFrame = { '12x18': 8000 }
  return {
    slug: 'dreamer',
    sku: 'SQ1',
    title: 'Dreamer',
    description: LONG,
    canonicalPath: '/artwork/prints/portraits/dreamer',
    images: ['https://img.test/a.jpg', 'https://img.test/b.jpg'],
    source: { isPrint: true, printOptions, printPrices },
    baseCents: 100,
    categoryTrail: ['Prints', 'Portraits'],
    topCategorySlug: 'prints',
    ...overrides,
  }
}

function original(overrides: Partial<FeedProductInput> = {}): FeedProductInput {
  return {
    slug: 'boss-lady',
    sku: 'SQ2',
    title: 'Boss lady',
    description: LONG,
    canonicalPath: '/artwork/paintings/boss-lady',
    images: ['/images/boss.jpg'],
    source: { isPrint: false },
    baseCents: 650000,
    categoryTrail: ['Paintings'],
    topCategorySlug: 'paintings',
    inventoryQuantity: 1,
    ...overrides,
  }
}

describe('buildFeedItems', () => {
  it('creates one grouped item per priced print combination with variant links', () => {
    const { items } = buildFeedItems([printProduct()], { siteUrl: SITE })
    expect(items).toHaveLength(2)
    const canvas = items[0]
    expect(canvas).toMatchObject({
      id: 'SQ1-canvas-fullframe-24x36',
      itemGroupId: 'dreamer',
      priceCents: 45000,
      availability: 'in_stock',
      material: 'Canvas',
      link: `${SITE}/artwork/prints/portraits/dreamer?material=canvas&frame=fullFrame&size=24x36`,
      imageLink: 'https://img.test/a.jpg',
      additionalImageLinks: ['https://img.test/b.jpg'],
    })
    expect(canvas.title).toContain('Dreamer - ')
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })

  it('emits a single ungrouped item for a one-price original on the base URL', () => {
    const { items } = buildFeedItems([original()], { siteUrl: SITE })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      id: 'SQ2',
      itemGroupId: null,
      priceCents: 650000,
      link: `${SITE}/artwork/paintings/boss-lady`,
      imageLink: `${SITE}/images/boss.jpg`,
      productType: 'Art > Paintings',
    })
  })

  it('marks sold-out and zero-stock originals out_of_stock', () => {
    expect(buildFeedItems([original({ soldOut: true })], { siteUrl: SITE }).items[0].availability).toBe(
      'out_of_stock'
    )
    expect(
      buildFeedItems([original({ inventoryQuantity: 0 })], { siteUrl: SITE }).items[0].availability
    ).toBe('out_of_stock')
  })

  it('skips products with no image, no price, or legacy-priced prints, and reports why', () => {
    const legacyPrint = printProduct({
      slug: 'legacy',
      source: { isPrint: true, printOptions: emptyPrintOptionsShape() },
    })
    const { items, skipped } = buildFeedItems(
      [
        original({ slug: 'no-img', images: [] }),
        original({ slug: 'no-price', baseCents: 0 }),
        legacyPrint,
      ],
      { siteUrl: SITE }
    )
    expect(items).toHaveLength(0)
    expect(skipped).toEqual([
      { slug: 'no-img', reason: 'no_image' },
      { slug: 'no-price', reason: 'no_price' },
      { slug: 'legacy', reason: 'print_without_explicit_prices' },
    ])
  })

  it('flags thin descriptions but still emits the item', () => {
    const { items, thinDescriptions } = buildFeedItems(
      [original({ description: 'Short.' })],
      { siteUrl: SITE }
    )
    expect(thinDescriptions).toEqual(['boss-lady'])
    expect(items[0].description).toBe('Short.')
  })

  it('keeps ids unique when two products share a sku', () => {
    const { items } = buildFeedItems(
      [original(), original({ slug: 'other' })],
      { siteUrl: SITE }
    )
    expect(items.map((i) => i.id)).toEqual(['SQ2', 'SQ2-other'])
  })

  it('truncates long titles', () => {
    const { items } = buildFeedItems([original({ title: 'T'.repeat(400) })], { siteUrl: SITE })
    expect(items[0].title.length).toBeLessThanOrEqual(150)
  })
})

describe('renderFeedXml', () => {
  it('escapes XML and renders required g: fields', () => {
    const { items } = buildFeedItems([original({ title: 'Black & "White" <1>' })], { siteUrl: SITE })
    const xml = renderFeedXml(items, { title: 'T', link: SITE, description: 'D' })
    expect(xml.startsWith('<?xml')).toBe(true)
    expect(xml).toContain('<g:title>Black &amp; &quot;White&quot; &lt;1&gt;</g:title>')
    expect(xml).toContain('<g:price>6500.00 USD</g:price>')
    expect(xml).toContain('<g:identifier_exists>no</g:identifier_exists>')
    expect(xml).toContain('<g:availability>in_stock</g:availability>')
    expect(xml).not.toContain('item_group_id')
  })

  it('escapeXml strips illegal control characters', () => {
    expect(escapeXml('a\u0001b&')).toBe('ab&amp;')
  })
})
