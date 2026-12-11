import { describe, expect, it } from 'vitest'
import {
  GENERIC_PAYMENT_MESSAGE,
  TEMPORARY_PROBLEM_MESSAGE,
  isIntegrationError,
  outcomeForSquareError,
  parseSquareErrorResponse,
  primarySquareError,
  shopperMessageForSquareError,
  squareErrorsFromPayment,
} from './payment-errors'

describe('parseSquareErrorResponse', () => {
  it('normalizes every error Square returns', () => {
    const body = JSON.stringify({
      errors: [
        { category: 'PAYMENT_METHOD_ERROR', code: 'CVV_FAILURE', detail: 'Card verification failed.' },
        { category: 'PAYMENT_METHOD_ERROR', code: 'GENERIC_DECLINE' },
      ],
    })
    expect(parseSquareErrorResponse(body, 402)).toEqual([
      { category: 'PAYMENT_METHOD_ERROR', code: 'CVV_FAILURE', detail: 'Card verification failed.' },
      { category: 'PAYMENT_METHOD_ERROR', code: 'GENERIC_DECLINE', detail: '' },
    ])
  })

  it('falls back to the raw text when the body is not JSON', () => {
    expect(parseSquareErrorResponse('Bad gateway', 502)).toEqual([
      { code: 'UNKNOWN', category: 'UNKNOWN', detail: 'Bad gateway' },
    ])
  })

  it('falls back to the HTTP status for an empty body', () => {
    expect(primarySquareError(parseSquareErrorResponse('', 500)).detail).toBe('HTTP 500')
  })

  it('keeps the raw body when it has no usable errors', () => {
    expect(primarySquareError(parseSquareErrorResponse('{"errors":[]}', 400)).detail).toBe('{"errors":[]}')
  })

  it('clips very long details', () => {
    const [error] = parseSquareErrorResponse('x'.repeat(2000), 500)
    expect(error.detail.length).toBeLessThan(600)
  })
})

describe('squareErrorsFromPayment', () => {
  it('reads card_details.errors from a failed payment', () => {
    const payment = {
      status: 'FAILED',
      card_details: { errors: [{ category: 'PAYMENT_METHOD_ERROR', code: 'INSUFFICIENT_FUNDS', detail: 'No funds.' }] },
    }
    expect(squareErrorsFromPayment(payment)).toEqual([
      { category: 'PAYMENT_METHOD_ERROR', code: 'INSUFFICIENT_FUNDS', detail: 'No funds.' },
    ])
  })

  it('returns an empty list when there is nothing to read', () => {
    expect(squareErrorsFromPayment(undefined)).toEqual([])
    expect(squareErrorsFromPayment({ status: 'CANCELED' })).toEqual([])
  })
})

describe('shopperMessageForSquareError', () => {
  it('gives specific, actionable messages for common declines', () => {
    expect(shopperMessageForSquareError({ code: 'INSUFFICIENT_FUNDS', category: 'PAYMENT_METHOD_ERROR' })).toMatch(
      /insufficient funds/i
    )
    expect(shopperMessageForSquareError({ code: 'CVV_FAILURE', category: 'PAYMENT_METHOD_ERROR' })).toMatch(/security code/i)
    expect(shopperMessageForSquareError({ code: 'ADDRESS_VERIFICATION_FAILURE', category: 'PAYMENT_METHOD_ERROR' })).toMatch(
      /postal code/i
    )
  })

  it('never exposes Square internals in a message', () => {
    for (const code of ['PAN_FAILURE', 'GENERIC_DECLINE', 'CARD_EXPIRED', 'SOMETHING_NEW']) {
      const message = shopperMessageForSquareError({ code, category: 'PAYMENT_METHOD_ERROR' })
      expect(message).not.toContain(code)
    }
  })

  it('reports provider-side problems as temporary', () => {
    expect(shopperMessageForSquareError({ code: 'INTERNAL_SERVER_ERROR', category: 'API_ERROR' })).toBe(
      TEMPORARY_PROBLEM_MESSAGE
    )
  })

  it('uses the generic message for unknown codes', () => {
    expect(shopperMessageForSquareError({ code: 'SOMETHING_NEW', category: 'PAYMENT_METHOD_ERROR' })).toBe(
      GENERIC_PAYMENT_MESSAGE
    )
  })
})

describe('classification', () => {
  it('treats payment-method errors as declines and everything else as errors', () => {
    expect(outcomeForSquareError({ category: 'PAYMENT_METHOD_ERROR' })).toBe('declined')
    expect(outcomeForSquareError({ category: 'API_ERROR' })).toBe('error')
  })

  it('flags authentication and request errors as integration problems', () => {
    expect(isIntegrationError({ category: 'AUTHENTICATION_ERROR' })).toBe(true)
    expect(isIntegrationError({ category: 'INVALID_REQUEST_ERROR' })).toBe(true)
    expect(isIntegrationError({ category: 'PAYMENT_METHOD_ERROR' })).toBe(false)
  })
})
