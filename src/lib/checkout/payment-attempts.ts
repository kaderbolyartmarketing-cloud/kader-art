import type { PaymentAttemptOutcome, SquareErrorDetail } from '../square/payment-errors'

/**
 * Persists failed payment attempts to `payment_attempts` so support can see *why* a shopper's
 * payment did not go through (the Square error code, category and detail), tied to the Square
 * order and customer email.
 */

export interface PaymentAttemptInput {
  outcome: PaymentAttemptOutcome
  /** Which code path observed the failure. */
  source: 'checkout' | 'webhook'
  squareOrderId?: string | null
  squarePaymentId?: string | null
  httpStatus?: number | null
  error: SquareErrorDetail
  /** Every error Square returned, kept for diagnosis when there is more than one. */
  allErrors?: SquareErrorDetail[]
  /** Order total in dollars. */
  amount?: number | null
  currency?: string | null
  customerEmail?: string | null
}

/** The slice of a Supabase client this module needs, so tests can pass a stub. */
export interface PaymentAttemptsClient {
  from(table: 'payment_attempts'): {
    insert(row: Record<string, unknown>): PromiseLike<{ error: { code?: string; message: string } | null }>
  }
}

/** Postgres unique violation: Square re-delivers webhooks, so a duplicate is expected, not an error. */
const UNIQUE_VIOLATION = '23505'

/** Record a failed attempt. Never throws — recording must not break checkout or the webhook. */
export async function recordPaymentAttempt(
  supabase: PaymentAttemptsClient,
  input: PaymentAttemptInput
): Promise<void> {
  try {
    const { error } = await supabase.from('payment_attempts').insert({
      outcome: input.outcome,
      source: input.source,
      square_order_id: input.squareOrderId ?? null,
      square_payment_id: input.squarePaymentId ?? null,
      http_status: input.httpStatus ?? null,
      error_code: input.error.code,
      error_category: input.error.category,
      error_detail: input.error.detail || null,
      raw_errors: input.allErrors && input.allErrors.length > 1 ? input.allErrors : null,
      amount: input.amount ?? null,
      currency: input.currency ?? 'USD',
      customer_email: input.customerEmail?.trim() || null,
    })

    if (error && error.code !== UNIQUE_VIOLATION) {
      console.error('[payment_attempts] failed to record attempt:', error.message)
    }
  } catch (err) {
    console.error('[payment_attempts] failed to record attempt:', err)
  }
}
