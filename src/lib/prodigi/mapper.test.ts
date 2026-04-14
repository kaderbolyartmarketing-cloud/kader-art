import { describe, expect, it, afterEach } from 'vitest'
import {
  buildProdigiCreateOrderRequest,
  buildRecipient,
  resolvePrintAssetUrl,
  type OrderCartItemSnapshot,
  type VariantFulfillmentMappingRow,
} from './mapper'

describe('resolvePrintAssetUrl', () => {
  const prevSite = process.env.NEXT_PUBLIC_SITE_URL

  afterEach(() => {
    if (prevSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
    else process.env.NEXT_PUBLIC_SITE_URL = prevSite
  })

  it('returns absolute URLs unchanged', () => {
    expect(
      resolvePrintAssetUrl({
        id: '1',
        name: 'x',
        price: 10,
        quantity: 1,
        assetUrl: 'https://cdn.example.com/a.jpg',
      })
    ).toBe('https://cdn.example.com/a.jpg')
  })

  it('prefixes relative paths with NEXT_PUBLIC_SITE_URL', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://shop.example'
    expect(
      resolvePrintAssetUrl({
        id: '1',
        name: 'x',
        price: 10,
        quantity: 1,
        image: '/images/a.jpg',
      })
    ).toBe('https://shop.example/images/a.jpg')
  })
})

describe('buildRecipient', () => {
  it('builds recipient from delivery + customer', () => {
    const r = buildRecipient({
      customerName: 'Jane Doe',
      customerEmail: 'j@test.com',
      customerPhone: null,
      delivery: {
        firstName: 'J',
        lastName: 'D',
        address: '123 Main St',
        city: 'Austin',
        state: 'TX',
        zip: '78701',
        phone: '555-0100',
        countryCode: 'US',
      },
    })
    expect(r.name).toBe('Jane Doe')
    expect(r.email).toBe('j@test.com')
    expect(r.phoneNumber).toBe('555-0100')
    expect(r.address.line1).toBe('123 Main St')
    expect(r.address.line2).toBeNull()
    expect(r.address.townOrCity).toBe('Austin')
    expect(r.address.countryCode).toBe('US')
  })

  it('maps addressLine2 to Prodigi line2 when present', () => {
    const r = buildRecipient({
      customerName: 'Jane Doe',
      delivery: {
        address: '123 Main St',
        addressLine2: 'Apt 4',
        city: 'Austin',
        state: 'TX',
        zip: '78701',
        countryCode: 'US',
      },
    })
    expect(r.address.line2).toBe('Apt 4')
  })

  it('throws when address line1 missing', () => {
    expect(() =>
      buildRecipient({
        customerName: 'X',
        delivery: {
          city: 'Austin',
          zip: '78701',
          address: '',
        },
      })
    ).toThrow(/address/i)
  })
})

describe('buildProdigiCreateOrderRequest', () => {
  const mapping: VariantFulfillmentMappingRow = {
    variant_id: 'var-1',
    prodigi_sku: 'GLOBAL-FAP-16x24',
    shipping_method: 'Standard',
    sizing: 'fillPrintArea',
    attributes: { wrap: 'Black' },
    asset_print_area: 'default',
  }

  const byVariantId = new Map<string, VariantFulfillmentMappingRow>([['var-1', mapping]])
  const bySku = new Map<string, VariantFulfillmentMappingRow>()

  it('omits unmapped lines and builds items for mapped lines', () => {
    const cartItems: OrderCartItemSnapshot[] = [
      { id: 'a', name: 'Other', price: 5, quantity: 1 },
      {
        id: 'b',
        name: 'Print',
        price: 12.5,
        quantity: 2,
        variantId: 'var-1',
        assetUrl: 'https://cdn.example.com/p.jpg',
      },
    ]

    const req = buildProdigiCreateOrderRequest({
      squareOrderId: 'sq_abc',
      idempotencyKey: 'k-sq_abc',
      customerEmail: 'b@test.com',
      delivery: {
        address: '1 Rd',
        city: 'NYC',
        zip: '10001',
        state: 'NY',
      },
      cartItems,
      mappingsByVariantId: byVariantId,
      mappingsBySku: bySku,
    })

    expect(req.items).toHaveLength(1)
    const line = req.items[0]!
    expect(line.sku).toBe('GLOBAL-FAP-16x24')
    expect(line.copies).toBe(2)
    expect(line.assets[0]!.url).toBe('https://cdn.example.com/p.jpg')
    expect(line.attributes?.wrap).toBe('Black')
    expect(req.shippingMethod).toBe('Standard')
  })

  it('resolves mapping by variantSku', () => {
    const cartItems: OrderCartItemSnapshot[] = [
      {
        id: 'c',
        name: 'Print',
        price: 10,
        quantity: 1,
        variantSku: 'MY-SKU-1',
        assetUrl: 'https://a.com/1.png',
      },
    ]
    const skuMap = new Map<string, VariantFulfillmentMappingRow>([
      ['MY-SKU-1', { ...mapping, variant_id: 'vid' }],
    ])

    const req = buildProdigiCreateOrderRequest({
      squareOrderId: 'sq_x',
      idempotencyKey: 'k-x',
      delivery: { address: '1', city: 'C', zip: '1' },
      cartItems,
      mappingsByVariantId: new Map(),
      mappingsBySku: skuMap,
    })

    expect(req.items).toHaveLength(1)
  })

  it('throws when no line maps', () => {
    expect(() =>
      buildProdigiCreateOrderRequest({
        squareOrderId: 'sq',
        idempotencyKey: 'k',
        delivery: { address: '1', city: 'C', zip: '1' },
        cartItems: [{ id: 'x', name: 'y', price: 1, quantity: 1 }],
        mappingsByVariantId: new Map(),
        mappingsBySku: new Map(),
      })
    ).toThrow(/No cart lines resolved/)
  })

  it('builds multiple mapped print lines with distinct Prodigi SKUs and attributes', () => {
    const m1: VariantFulfillmentMappingRow = {
      variant_id: 'va',
      prodigi_sku: 'GLOBAL-CAN-10X10',
      shipping_method: 'Express',
      sizing: 'fitPrintArea',
      attributes: { wrap: 'ImageWrap' },
      asset_print_area: 'default',
    }
    const m2: VariantFulfillmentMappingRow = {
      variant_id: 'vb',
      prodigi_sku: 'GLOBAL-FAP-16x24',
      shipping_method: 'Overnight',
      sizing: 'stretchToPrintArea',
      attributes: { color: 'black' },
      asset_print_area: 'default',
    }
    const byId = new Map<string, VariantFulfillmentMappingRow>([
      ['va', m1],
      ['vb', m2],
    ])

    const req = buildProdigiCreateOrderRequest({
      squareOrderId: 'sq_multi',
      idempotencyKey: 'km',
      delivery: { address: '10 St', city: 'Town', zip: '90210', state: 'CA' },
      cartItems: [
        {
          id: 'L1',
          name: 'Canvas',
          price: 40,
          quantity: 1,
          variantId: 'va',
          assetUrl: 'https://cdn.example.com/c.jpg',
        },
        {
          id: 'L2',
          name: 'Paper',
          price: 25,
          quantity: 2,
          variantId: 'vb',
          printMaterial: 'paper',
          sizeLabel: 'Large (24" x 32")',
          assetUrl: 'https://cdn.example.com/p.jpg',
        },
      ],
      mappingsByVariantId: byId,
      mappingsBySku: new Map(),
    })

    expect(req.items).toHaveLength(2)
    expect(req.items[0]!.sku).toBe('GLOBAL-CAN-10X10')
    expect(req.items[0]!.copies).toBe(1)
    expect(req.items[0]!.sizing).toBe('fitPrintArea')
    expect(req.items[0]!.attributes?.wrap).toBe('ImageWrap')
    expect(req.items[1]!.sku).toBe('GLOBAL-FAP-16x24')
    expect(req.items[1]!.copies).toBe(2)
    expect(req.items[1]!.sizing).toBe('stretchToPrintArea')
    expect(req.items[1]!.attributes?.color).toBe('black')
    expect(req.shippingMethod).toBe('Express')
  })
})
