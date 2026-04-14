import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getShippingCentsForCountry,
  normalizeCountryCode,
  subtotalCentsFromCartItems,
} from './shipping'

beforeEach(() => {
  vi.unstubAllEnvs()
  vi.stubEnv('NEXT_PUBLIC_DOMESTIC_SHIPPING_CENTS', '0')
  vi.stubEnv('NEXT_PUBLIC_INTERNATIONAL_SHIPPING_CENTS', '3500')
})

describe('subtotalCentsFromCartItems', () => {
  it('sums line totals in cents', () => {
    expect(
      subtotalCentsFromCartItems([
        { price: 10.5, quantity: 2 },
        { price: 1, quantity: 1 },
      ])
    ).toBe(2200)
  })
})

describe('normalizeCountryCode', () => {
  it('defaults invalid input to US', () => {
    expect(normalizeCountryCode('')).toBe('US')
    expect(normalizeCountryCode('XXY')).toBe('US')
  })

  it('uppercases two-letter codes', () => {
    expect(normalizeCountryCode('gb')).toBe('GB')
  })
})

describe('getShippingCentsForCountry', () => {
  it('uses domestic rate for US and international otherwise', () => {
    expect(getShippingCentsForCountry('US')).toBe(0)
    expect(getShippingCentsForCountry('CA')).toBe(3500)
  })
})
