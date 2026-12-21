import { describe, expect, it } from 'vitest'
import { deliveryAsText, readOrderDelivery } from './delivery'

describe('readOrderDelivery', () => {
  const snapshot = {
    firstName: 'Ana',
    lastName: 'Diallo',
    address: '12 Main St',
    addressLine2: 'Apt 4',
    city: 'Brooklyn',
    state: 'NY',
    zip: '11201',
    phone: '+1 555 123 4567',
    countryCode: 'US',
    attribution: { fbp: 'fb.1.1.1', ip: '1.2.3.4' },
  }

  it('builds mailing-order address lines and a one-line summary', () => {
    expect(readOrderDelivery(snapshot)).toEqual({
      recipient: 'Ana Diallo',
      addressLines: ['12 Main St', 'Apt 4', 'Brooklyn, NY 11201', 'United States'],
      phone: '+1 555 123 4567',
      summary: 'Brooklyn, NY, United States',
    })
  })

  it('never exposes attribution data', () => {
    expect(JSON.stringify(readOrderDelivery(snapshot))).not.toContain('fb.1.1.1')
  })

  it('falls back to the order row name and phone, and skips missing parts', () => {
    const d = readOrderDelivery(
      { address: '5 Rue Z', city: 'Paris', countryCode: 'FR' },
      { name: 'Jean Roy', phone: '+33 1 00' }
    )
    expect(d).toMatchObject({
      recipient: 'Jean Roy',
      phone: '+33 1 00',
      addressLines: ['5 Rue Z', 'Paris', 'France'],
    })
  })

  it('returns null when there is nothing to show', () => {
    expect(readOrderDelivery(null)).toBeNull()
    expect(readOrderDelivery({})).toBeNull()
    expect(readOrderDelivery('x')).toBeNull()
  })

  it('formats copyable text', () => {
    expect(deliveryAsText(readOrderDelivery(snapshot)!)).toBe(
      'Ana Diallo\n12 Main St\nApt 4\nBrooklyn, NY 11201\nUnited States\n+1 555 123 4567'
    )
  })
})
