import { describe, expect, it } from 'vitest'
import { csvRowSchema, priceStringToCents } from './csv'

describe('priceStringToCents', () => {
  it('treats integers without a decimal as cents (Squarespace export)', () => {
    expect(priceStringToCents('9900')).toBe(9900)
    expect(priceStringToCents('7480')).toBe(7480)
    expect(priceStringToCents('0')).toBe(0)
  })

  it('treats values with a decimal as dollars', () => {
    expect(priceStringToCents('99.00')).toBe(9900)
    expect(priceStringToCents('100.50')).toBe(10050)
  })
})

describe('csvRowSchema', () => {
  it('parses inventory_quantity from normalized column', () => {
    const row = csvRowSchema.parse({
      product_slug: 'a',
      product_title: 'A',
      sku: 'SKU1',
      price: '9900',
      inventory_quantity: '3',
    })
    expect(row.price).toBe(9900)
    expect(row.inventory_quantity).toBe(3)
  })

  it('parses optional top_category_slug and subcategory_slug', () => {
    const row = csvRowSchema.parse({
      product_slug: 'a',
      product_title: 'A',
      sku: 'SKU1',
      price: '1000',
      inventory_quantity: '1',
      top_category_slug: '  paintings  ',
      subcategory_slug: 'abstracts',
    })
    expect(row.top_category_slug).toBe('paintings')
    expect(row.subcategory_slug).toBe('abstracts')
  })
})
