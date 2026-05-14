export const FULFILLMENT_STATUSES = ['new_order', 'print_processing', 'shipped', 'delivered'] as const

export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number]

export function fulfillmentStatusLabel(status: string | null | undefined): string {
  const v = status ?? 'new_order'
  switch (v) {
    case 'new_order':
      return 'New Order'
    case 'print_processing':
      return 'Print Processing'
    case 'shipped':
      return 'Shipped'
    case 'delivered':
      return 'Delivered'
    default:
      return 'New Order'
  }
}

/** DB null/unknown → canonical value for selects and API */
export function normalizeFulfillmentStatus(status: string | null | undefined): FulfillmentStatus {
  if (status === 'print_processing' || status === 'shipped' || status === 'delivered') return status
  return 'new_order'
}

export function orderHasPrintItems(cartItems: unknown): boolean {
  if (!Array.isArray(cartItems)) return false
  return cartItems.some((row: { is_print?: boolean; isPrint?: boolean }) =>
    Boolean(row && (row.is_print === true || row.isPrint === true))
  )
}

export function allowedFulfillmentStatuses(hasPrint: boolean): FulfillmentStatus[] {
  if (hasPrint) return [...FULFILLMENT_STATUSES]
  return ['new_order', 'shipped', 'delivered']
}

export function isAllowedFulfillmentStatus(
  hasPrint: boolean,
  value: string
): value is FulfillmentStatus {
  return (allowedFulfillmentStatuses(hasPrint) as string[]).includes(value)
}

export function formatCartItemsSummary(cartItems: unknown): string {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return '—'
  return cartItems
    .map((i: { name?: string; quantity?: number }) => {
      const name = typeof i?.name === 'string' && i.name.trim() ? i.name.trim() : 'Item'
      const q = typeof i?.quantity === 'number' && Number.isFinite(i.quantity) ? i.quantity : 1
      return `${name} × ${q}`
    })
    .join(', ')
}