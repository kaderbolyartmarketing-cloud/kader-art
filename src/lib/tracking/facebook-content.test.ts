import { describe, expect, it } from 'vitest'
import { buildFacebookContents, parseCommerceLines, resolveContentId } from './facebook-content'

describe('resolveContentId', () => {
  it('prefers the feed-aligned id, then sku, product id, cart id', () => {
    expect(resolveContentId({ contentId: 'SQ1-canvas', variantSku: 'SQ1', productId: 'uuid', id: 'cart' })).toBe('SQ1-canvas')
    expect(resolveContentId({ variantSku: 'SQ1', productId: 'uuid', id: 'cart' })).toBe('SQ1')
    expect(resolveContentId({ productId: 'uuid', id: 'cart' })).toBe('uuid')
    expect(resolveContentId({ id: 'cart' })).toBe('cart')
    expect(resolveContentId({ contentId: '  ' })).toBeNull()
  })
})

describe('buildFacebookContents', () => {
  it('builds ids, contents and total quantity', () => {
    expect(
      buildFacebookContents([
        { contentId: 'A', price: 100, quantity: 2 },
        { variantSku: 'B', price: '50.5' },
        { price: 1 }, // no id: skipped
      ])
    ).toEqual({
      content_ids: ['A', 'B'],
      contents: [
        { id: 'A', quantity: 2, item_price: 100 },
        { id: 'B', quantity: 1, item_price: 50.5 },
      ],
      content_type: 'product',
      num_items: 3,
    })
  })

  it('returns null when nothing is identifiable', () => {
    expect(buildFacebookContents([])).toBeNull()
    expect(buildFacebookContents([{ price: 5 }])).toBeNull()
  })
})

describe('parseCommerceLines', () => {
  it('accepts arrays and JSON strings and rejects junk', () => {
    expect(parseCommerceLines([{ id: 'a' }])).toEqual([{ id: 'a' }])
    expect(parseCommerceLines('[{"id":"a"}]')).toEqual([{ id: 'a' }])
    expect(parseCommerceLines('not json')).toEqual([])
    expect(parseCommerceLines({ id: 'a' })).toEqual([])
    expect(parseCommerceLines(null)).toEqual([])
  })
})
