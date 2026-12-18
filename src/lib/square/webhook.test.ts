import crypto from 'crypto'
import { describe, expect, it } from 'vitest'
import { computeSquareSignature, planCompletedPayment, verifySquareSignature } from './webhook'

const URL = 'https://kaderbolyart.com/api/webhooks/square'
const KEY = 'test-signature-key'
const BODY = JSON.stringify({ type: 'order.updated', data: { object: { order_updated: { order_id: 'o1' } } } })

describe('Square signature', () => {
  it('is base64 HMAC-SHA256 over notification URL + raw body', () => {
    const expected = crypto.createHmac('sha256', KEY).update(URL + BODY).digest('base64')
    expect(computeSquareSignature(URL, BODY, KEY)).toBe(expected)
  })

  it('accepts a matching signature', () => {
    expect(verifySquareSignature(computeSquareSignature(URL, BODY, KEY), URL, BODY, KEY)).toBe(true)
  })

  it('rejects a different URL, body or key', () => {
    const signature = computeSquareSignature(URL, BODY, KEY)
    expect(verifySquareSignature(signature, `${URL}/`, BODY, KEY)).toBe(false)
    expect(verifySquareSignature(signature, URL, `${BODY} `, KEY)).toBe(false)
    expect(verifySquareSignature(signature, URL, BODY, 'other-key')).toBe(false)
  })

  it('rejects missing or malformed signatures without throwing', () => {
    expect(verifySquareSignature(null, URL, BODY, KEY)).toBe(false)
    expect(verifySquareSignature('', URL, BODY, KEY)).toBe(false)
    expect(verifySquareSignature('short', URL, BODY, KEY)).toBe(false)
  })
})

describe('planCompletedPayment', () => {
  it('normal flow: checkout already marked the order paid, first webhook delivery', () => {
    expect(planCompletedPayment({ orderRow: { status: 'paid' }, purchaseClaimed: true })).toEqual({
      orderWrite: 'none',
      sendSalesEmails: false,
      runOneTimeSteps: true,
    })
  })

  it('checkout crashed after charging: order still pending', () => {
    expect(planCompletedPayment({ orderRow: { status: 'payment_pending' }, purchaseClaimed: true })).toEqual({
      orderWrite: 'mark_paid',
      sendSalesEmails: true,
      runOneTimeSteps: true,
    })
  })

  it('checkout crashed before saving the order', () => {
    expect(planCompletedPayment({ orderRow: null, purchaseClaimed: true })).toEqual({
      orderWrite: 'insert',
      sendSalesEmails: true,
      runOneTimeSteps: true,
    })
  })

  it('repeat delivery (payment.updated after payment.created, or a retry) does nothing one-time', () => {
    expect(planCompletedPayment({ orderRow: { status: 'paid' }, purchaseClaimed: false })).toEqual({
      orderWrite: 'none',
      sendSalesEmails: false,
      runOneTimeSteps: false,
    })
  })
})
