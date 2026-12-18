import { describe, expect, it } from 'vitest'
import { isCompletedSquareOrder, readSquareOrderEvent } from './order-events'

describe('readSquareOrderEvent', () => {
  it('reads the order_updated summary Square actually sends', () => {
    const event = {
      type: 'order.updated',
      data: {
        type: 'order_updated',
        id: 'o1',
        object: { order_updated: { order_id: 'o1', state: 'COMPLETED', version: 4 } },
      },
    }
    expect(readSquareOrderEvent(event)).toEqual({ orderId: 'o1', state: 'COMPLETED' })
    expect(isCompletedSquareOrder(readSquareOrderEvent(event))).toBe(true)
  })

  it('reads order_created and a full order object', () => {
    expect(
      readSquareOrderEvent({ data: { object: { order_created: { order_id: 'o2', state: 'OPEN' } } } })
    ).toEqual({ orderId: 'o2', state: 'OPEN' })
    expect(readSquareOrderEvent({ data: { object: { order: { id: 'o3', state: 'COMPLETED' } } } })).toEqual({
      orderId: 'o3',
      state: 'COMPLETED',
    })
  })

  it('returns null for payloads without an order id', () => {
    expect(readSquareOrderEvent({ data: { object: { order_updated: { state: 'COMPLETED' } } } })).toBeNull()
    expect(readSquareOrderEvent({})).toBeNull()
    expect(readSquareOrderEvent(null)).toBeNull()
  })
})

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
