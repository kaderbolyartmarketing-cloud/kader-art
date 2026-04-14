import { describe, expect, it } from 'vitest'
import { injectImageUrlsFromLookup, transformSquarespaceRows, type SquarespaceRow } from './squarespace'

describe('transformSquarespaceRows', () => {
  it('maps Squarespace fields into normalized import rows', () => {
    const rows: SquarespaceRow[] = [
      {
        Title: 'Migration (Print)',
        Description: '<p>Dimensions: 30 x 40 in</p><p>Medium: Acrylic</p>',
        SKU: 'SQ-001',
        'Product URL': 'migration-print',
        Visible: 'Yes',
        Categories: '/prints,/featured',
        'Hosted Image URLs': 'https://cdn.example.com/a.jpg https://cdn.example.com/b.jpg',
        Price: '100.00',
        'Sale Price': '80.00',
        'On Sale': 'Yes',
        Stock: '5',
        'Option Value 1': 'Full Frame',
        'Option Value 2': 'Large',
      },
    ]

    const out = transformSquarespaceRows(rows)
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({
      product_slug: 'migration-print',
      product_status: 'published',
      category_slugs: 'prints|featured',
      image_urls: 'https://cdn.example.com/a.jpg|https://cdn.example.com/b.jpg',
      price: '80.00',
      option1: 'Full Frame',
      option2: 'Large',
      inventory_quantity: '5',
      dimensions: '30 x 40 in',
      medium: 'Acrylic',
      is_print: 'true',
    })
  })

  it('supports continuation rows for variants', () => {
    const rows: SquarespaceRow[] = [
      {
        Title: 'Parent Product',
        Description: '<p>Size: 20 x 20</p>',
        SKU: 'PARENT-1',
        'Product URL': 'parent-product',
        Visible: 'No',
        Categories: '/paintings',
        'Hosted Image URLs': 'https://cdn.example.com/p.jpg',
        Price: '200.00',
        Stock: '1',
      },
      {
        SKU: 'PARENT-2',
        Price: '250.00',
        Stock: '2',
        'Option Value 1': 'Framed',
      },
    ]

    const out = transformSquarespaceRows(rows)
    expect(out).toHaveLength(2)
    expect(out[0].product_slug).toBe('parent-product')
    expect(out[1].product_slug).toBe('parent-product')
    expect(out[1].product_title).toBe('Parent Product')
    expect(out[1].sku).toBe('PARENT-2')
    expect(out[1].option1).toBe('Framed')
    expect(out[1].inventory_quantity).toBe('2')
  })

  it('maps Stock to inventory_quantity on each variant row', () => {
    const out = transformSquarespaceRows([
      {
        Title: 'Item',
        Description: '<p>x</p>',
        SKU: 'A',
        'Product URL': 'item',
        Visible: 'Yes',
        Categories: '/paintings',
        Price: '100.00',
        Stock: '12',
      },
    ])
    expect(out[0].inventory_quantity).toBe('12')
  })
})

describe('injectImageUrlsFromLookup', () => {
  it('fills missing image_urls from uploaded lookup', () => {
    const [row] = transformSquarespaceRows([
      {
        Title: 'No Hosted Image',
        Description: '<p>Test</p>',
        SKU: 'SKU-1',
        'Product URL': 'no-hosted-image',
        Visible: 'Yes',
        Categories: '/prints',
        Price: '10.00',
        Stock: '1',
      },
    ])

    const out = injectImageUrlsFromLookup([row], {
      'no-hosted-image': ['https://storage.example.com/1.jpg', 'https://storage.example.com/2.jpg'],
    })

    expect(out[0].image_urls).toBe(
      'https://storage.example.com/1.jpg|https://storage.example.com/2.jpg'
    )
  })
})

