/**
 * Square order webhook helpers.
 *
 * A Square order is created in the OPEN state before the card is charged, so `order.created`
 * and early `order.updated` events fire while the shopper is still paying. Only a COMPLETED
 * order means the sale is finished.
 */

export interface SquareOrderEventPayload {
  id?: string;
  state?: string;
}

export function isCompletedSquareOrder(order: SquareOrderEventPayload | null | undefined): boolean {
  return !!order && order.state === 'COMPLETED';
}
