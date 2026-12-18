/**
 * Square webhook helpers (no I/O): signature verification and the decision of what a completed
 * payment event is allowed to do.
 */

import crypto from 'crypto';

/** Header carrying Square's HMAC-SHA256 signature (the legacy SHA-1 `x-square-signature` is ignored). */
export const SQUARE_SIGNATURE_HEADER = 'x-square-hmacsha256-signature';

/**
 * Square signs `notificationUrl + rawBody` with the subscription's signature key and sends the
 * base64 HMAC-SHA256. The URL must be exactly the one registered on the subscription.
 */
export function computeSquareSignature(notificationUrl: string, body: string, signatureKey: string): string {
  return crypto.createHmac('sha256', signatureKey).update(notificationUrl + body).digest('base64');
}

export function verifySquareSignature(
  signature: string | null | undefined,
  notificationUrl: string,
  body: string,
  signatureKey: string
): boolean {
  if (!signature) return false;
  const expected = Buffer.from(computeSquareSignature(notificationUrl, body, signatureKey));
  const received = Buffer.from(signature);
  // timingSafeEqual throws on length mismatch; a different length is simply a bad signature.
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

export type CompletedPaymentPlan = {
  /** insert: no local order row (checkout crashed before saving); mark_paid: row exists but unpaid. */
  orderWrite: 'insert' | 'mark_paid' | 'none';
  /** Sales emails go out from the checkout route; the webhook only covers a checkout that never got that far. */
  sendSalesEmails: boolean;
  /** Steps that must happen exactly once per order (marketing totals, Mailchimp order, abandoned-cart recovery). */
  runOneTimeSteps: boolean;
};

/**
 * Square can deliver `payment.created` and `payment.updated` both as COMPLETED, and retries any
 * delivery it thinks failed. `purchaseClaimed` is true only for the first delivery for this order
 * (it inserted the unique purchase row). Idempotent steps (Prodigi, Meta CAPI) run regardless.
 */
export function planCompletedPayment(input: {
  orderRow: { status?: string | null } | null;
  purchaseClaimed: boolean;
}): CompletedPaymentPlan {
  const alreadyPaid = input.orderRow?.status === 'paid';
  return {
    orderWrite: !input.orderRow ? 'insert' : alreadyPaid ? 'none' : 'mark_paid',
    sendSalesEmails: input.purchaseClaimed && !alreadyPaid,
    runOneTimeSteps: input.purchaseClaimed,
  };
}
