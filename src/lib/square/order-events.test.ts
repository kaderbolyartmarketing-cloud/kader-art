import { describe, expect, it } from 'vitest'
import { isCompletedSquareOrder } from './order-events'

describe('isCompletedSquareOrder', () => {
  it('is true only for COMPLETED orders', () => {
    expect(isCompletedSquareOrder({ id: 'o1', state: 'COMPLETED' })).toBe(true)
  })

  it('ignores OPEN orders, which exist before payment', () => {
    expect(isCompletedSquareOrder({ id: 'o1', state: 'OPEN' })).toBe(false)
  })

  it('ignores canceled, draft and missing orders', () => {
    expect(isCompletedSquareOrder({ id: 'o1', state: 'CANCELED' })).toBe(false)
    expect(isCompletedSquareOrder({ id: 'o1', state: 'DRAFT' })).toBe(false)
    expect(isCompletedSquareOrder(undefined)).toBe(false)
    expect(isCompletedSquareOrder(null)).toBe(false)
  })
})
