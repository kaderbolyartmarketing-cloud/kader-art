import { describe, expect, it, vi } from 'vitest'
import { recordPaymentAttempt, type PaymentAttemptsClient } from './payment-attempts'

function stubClient(result: { error: { code?: string; message: string } | null } | Error) {
  const insert = vi.fn(async () => {
    if (result instanceof Error) throw result
    return result
  })
  const client: PaymentAttemptsClient = { from: () => ({ insert }) }
  return { client, insert }
}

const attempt = {
  outcome: 'declined' as const,
  source: 'checkout' as const,
  squareOrderId: 'order-1',
  httpStatus: 402,
  error: { code: 'CVV_FAILURE', category: 'PAYMENT_METHOD_ERROR', detail: 'Bad CVV' },
  amount: 125,
  customerEmail: ' jane@example.com ',
}

describe('recordPaymentAttempt', () => {
  it('stores the Square reason alongside the order and customer', async () => {
    const { client, insert } = stubClient({ error: null })
    await recordPaymentAttempt(client, attempt)
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: 'declined',
        source: 'checkout',
        square_order_id: 'order-1',
        error_code: 'CVV_FAILURE',
        error_category: 'PAYMENT_METHOD_ERROR',
        error_detail: 'Bad CVV',
        http_status: 402,
        amount: 125,
        currency: 'USD',
        customer_email: 'jane@example.com',
        raw_errors: null,
      })
    )
  })

  it('keeps every error only when Square returned more than one', async () => {
    const { client, insert } = stubClient({ error: null })
    const second = { code: 'GENERIC_DECLINE', category: 'PAYMENT_METHOD_ERROR', detail: '' }
    await recordPaymentAttempt(client, { ...attempt, allErrors: [attempt.error, second] })
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ raw_errors: [attempt.error, second] }))
  })

  it('does not throw or log when a webhook retry hits the unique index', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { client } = stubClient({ error: { code: '23505', message: 'duplicate key' } })
    await expect(recordPaymentAttempt(client, attempt)).resolves.toBeUndefined()
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('swallows and logs other database failures', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { client } = stubClient({ error: { code: '42P01', message: 'relation does not exist' } })
    await expect(recordPaymentAttempt(client, attempt)).resolves.toBeUndefined()
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('swallows thrown errors', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { client } = stubClient(new Error('network down'))
    await expect(recordPaymentAttempt(client, attempt)).resolves.toBeUndefined()
    spy.mockRestore()
  })
})
