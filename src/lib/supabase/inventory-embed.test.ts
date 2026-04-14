import { describe, expect, it } from 'vitest'
import { getVariantInventory } from './inventory-embed'

describe('getVariantInventory', () => {
  it('reads PostgREST 1:1 object shape', () => {
    expect(getVariantInventory({ quantity: 7, low_stock_threshold: 3 })).toEqual({
      quantity: 7,
      low_stock_threshold: 3,
    })
  })

  it('reads legacy array shape', () => {
    expect(getVariantInventory([{ quantity: 4, low_stock_threshold: 5 }])).toEqual({
      quantity: 4,
      low_stock_threshold: 5,
    })
  })

  it('returns null for missing', () => {
    expect(getVariantInventory(null)).toBeNull()
    expect(getVariantInventory(undefined)).toBeNull()
  })
})
