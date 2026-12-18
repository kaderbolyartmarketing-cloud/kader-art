/**
 * Square order webhook helpers.
 *
 * A Square order is created in the OPEN state before the card is charged, so `order.created`
 * and early `order.updated` events fire while the shopper is still paying. Only a COMPLETED
 * order means the sale is finished.
 */

export interface SquareOrderEventPayload {
  id?: string;
  order_id?: string;
  state?: string | null;
}

export function isCompletedSquareOrder(order: SquareOrderEventPayload | null | undefined): boolean {
  return !!order && order.state === 'COMPLETED';
}

/**
 * Order events carry a summary, not the full order: `data.object.order_updated` (or
 * `order_created`) with `order_id` and `state`. Older payloads and tests may use `data.object.order`.
 */
export function readSquareOrderEvent(event: unknown): { orderId: string; state: string | null } | null {
  const object = (event as { data?: { object?: Record<string, unknown> } } | null)?.data?.object;
  if (!object || typeof object !== 'object') return null;
  const summary = (object.order_updated ?? object.order_created ?? object.order) as
    | SquareOrderEventPayload
    | undefined;
  if (!summary || typeof summary !== 'object') return null;
  const orderId = summary.order_id ?? summary.id;
  if (typeof orderId !== 'string' || !orderId) return null;
  return { orderId, state: typeof summary.state === 'string' ? summary.state : null };
}
