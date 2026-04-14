/**
 * Helpers for aggregating storefront `orders` (canonical paid sales).
 */

export interface PaidOrderRow {
  id: string
  square_order_id: string | null
  total_amount: string | number | null
  cart_items: unknown
  paid_at: string | null
}

export function parseOrderTotal(order: Pick<PaidOrderRow, 'total_amount'>): number {
  const v = order.total_amount
  if (v === null || v === undefined) return 0
  const n = typeof v === 'number' ? v : parseFloat(String(v))
  return Number.isFinite(n) ? n : 0
}

/** Sum line quantities from `orders.cart_items` JSON snapshot. */
export function unitsFromCartItemsJson(cartItems: unknown): number {
  if (!Array.isArray(cartItems)) return 0
  return cartItems.reduce((sum, raw) => {
    const item = raw as { quantity?: unknown }
    const q = item.quantity
    const n = typeof q === 'number' ? q : parseInt(String(q ?? '1'), 10)
    return sum + (Number.isFinite(n) && n > 0 ? n : 1)
  }, 0)
}
