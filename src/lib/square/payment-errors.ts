/**
 * Square payment error parsing and shopper-facing messaging.
 *
 * Square reports failures as `{ errors: [{ category, code, detail }] }`, both in API error
 * responses and in `payment.card_details.errors` on failed payments. This module turns that
 * into one normalized shape so checkout, the webhook and the admin all describe a failure the
 * same way, and so raw Square text never has to be shown to a shopper.
 */

export interface SquareErrorDetail {
  code: string
  category: string
  detail: string
}

/** How an attempt ended. `declined` is a payment-method problem; `error` is everything else. */
export type PaymentAttemptOutcome = 'declined' | 'failed' | 'canceled' | 'error'

const UNKNOWN_ERROR: SquareErrorDetail = { code: 'UNKNOWN', category: 'UNKNOWN', detail: '' }

const MAX_DETAIL_LENGTH = 500

function clip(value: string): string {
  return value.length > MAX_DETAIL_LENGTH ? `${value.slice(0, MAX_DETAIL_LENGTH)}…` : value
}

function normalizeErrorList(value: unknown): SquareErrorDetail[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object')
    .map((entry) => ({
      code: typeof entry.code === 'string' && entry.code ? entry.code : UNKNOWN_ERROR.code,
      category:
        typeof entry.category === 'string' && entry.category ? entry.category : UNKNOWN_ERROR.category,
      detail: typeof entry.detail === 'string' ? clip(entry.detail) : '',
    }))
}

/** Parse the body of a failed Square API response. Never throws; falls back to the raw text. */
export function parseSquareErrorResponse(bodyText: string, httpStatus: number): SquareErrorDetail[] {
  try {
    const parsed = JSON.parse(bodyText) as { errors?: unknown }
    const errors = normalizeErrorList(parsed?.errors)
    if (errors.length > 0) return errors
  } catch {
    // Not JSON (proxy error page, empty body, ...) — fall through to the raw text.
  }
  return [{ ...UNKNOWN_ERROR, detail: clip(bodyText.trim() || `HTTP ${httpStatus}`) }]
}

/** Errors Square attaches to a failed payment object (`card_details.errors`). */
export function squareErrorsFromPayment(payment: unknown): SquareErrorDetail[] {
  if (!payment || typeof payment !== 'object') return []
  const cardDetails = (payment as { card_details?: { errors?: unknown } }).card_details
  return normalizeErrorList(cardDetails?.errors)
}

export function primarySquareError(errors: SquareErrorDetail[]): SquareErrorDetail {
  return errors[0] ?? UNKNOWN_ERROR
}

const TRY_ANOTHER_CARD = 'Please try another card or contact your bank.'

const MESSAGES_BY_CODE: Record<string, string> = {
  GENERIC_DECLINE: `Your card was declined. ${TRY_ANOTHER_CARD}`,
  CARD_DECLINED: `Your card was declined. ${TRY_ANOTHER_CARD}`,
  PAN_FAILURE: `Your card number was not accepted. Please check it, or ${TRY_ANOTHER_CARD.toLowerCase()}`,
  INVALID_CARD: 'That card number is not valid. Please check it and try again.',
  CARD_NOT_SUPPORTED: `That card type isn't supported. ${TRY_ANOTHER_CARD}`,
  INSUFFICIENT_FUNDS: `Your card has insufficient funds. ${TRY_ANOTHER_CARD}`,
  TRANSACTION_LIMIT: `This amount is over your card's limit. ${TRY_ANOTHER_CARD}`,
  PAYMENT_LIMIT_EXCEEDED: `This amount is over your card's limit. ${TRY_ANOTHER_CARD}`,
  CVV_FAILURE: 'The security code (CVV) did not match. Please check it and try again.',
  VERIFY_CVV_FAILURE: 'The security code (CVV) did not match. Please check it and try again.',
  ADDRESS_VERIFICATION_FAILURE:
    'The billing postal code did not match your card. Please check it and try again.',
  VERIFY_AVS_FAILURE:
    'The billing postal code did not match your card. Please check it and try again.',
  INVALID_POSTAL_CODE: 'The billing postal code is not valid. Please check it and try again.',
  INVALID_EXPIRATION: 'The card expiration date is not valid. Please check it and try again.',
  BAD_EXPIRATION: 'The card expiration date is not valid. Please check it and try again.',
  CARD_EXPIRED: `Your card has expired. ${TRY_ANOTHER_CARD}`,
  EXPIRATION_FAILURE: `Your card has expired. ${TRY_ANOTHER_CARD}`,
  CARD_TOKEN_EXPIRED: 'Your payment session expired. Please re-enter your card and try again.',
  CARD_TOKEN_USED: 'Your payment session expired. Please re-enter your card and try again.',
  CARD_DECLINED_VERIFICATION_REQUIRED: `Your bank needs to verify this payment. ${TRY_ANOTHER_CARD}`,
}

export const TEMPORARY_PROBLEM_MESSAGE =
  'We had a temporary problem reaching our payment provider. Please wait a moment and try again.'

export const GENERIC_PAYMENT_MESSAGE =
  'Payment could not be authorized. Please verify your card details and try again.'

/** Message that is always safe to show a shopper — never contains raw Square text. */
export function shopperMessageForSquareError(error: Pick<SquareErrorDetail, 'code' | 'category'>): string {
  const byCode = MESSAGES_BY_CODE[error.code]
  if (byCode) return byCode
  if (error.category === 'API_ERROR' || error.category === 'RATE_LIMIT_ERROR') {
    return TEMPORARY_PROBLEM_MESSAGE
  }
  return GENERIC_PAYMENT_MESSAGE
}

/**
 * Errors that mean *our* setup is broken (bad access token, wrong location, malformed request)
 * rather than the shopper's card. These deserve a louder log line than a normal decline.
 */
export function isIntegrationError(error: Pick<SquareErrorDetail, 'category'>): boolean {
  return error.category === 'AUTHENTICATION_ERROR' || error.category === 'INVALID_REQUEST_ERROR'
}

export function outcomeForSquareError(error: Pick<SquareErrorDetail, 'category'>): PaymentAttemptOutcome {
  return error.category === 'PAYMENT_METHOD_ERROR' ? 'declined' : 'error'
}
