import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendCapiPurchase } from './purchase'

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex')

const SETTINGS = [
  { setting_key: 'facebook_pixel_id', setting_value: '123' },
  { setting_key: 'facebook_capi_access_token', setting_value: 'tok' },
]

/** Minimal stand-in for the two queries sendCapiPurchase makes. */
function fakeSupabase(orderRow: Record<string, unknown> | null = null, settings = SETTINGS) {
  return {
    from: (table: string) => ({
      select: () => ({
        in: async () => ({ data: table === 'site_settings' ? settings : [], error: null }),
        eq: () => ({ maybeSingle: async () => ({ data: orderRow, error: null }) }),
      }),
    }),
  } as unknown as SupabaseClient
}

function mockFetch() {
  const fn = vi.fn(async () => new Response('{}', { status: 200 }))
  vi.stubGlobal('fetch', fn)
  return fn
}

function sentEvent(fn: ReturnType<typeof mockFetch>) {
  const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit]
  return JSON.parse(String(init.body)).data[0]
}

afterEach(() => vi.unstubAllGlobals())

describe('sendCapiPurchase', () => {
  it('sends Purchase with the shared event id, hashed email and raw fbp/fbc', async () => {
    const fetchMock = mockFetch()
    await sendCapiPurchase(fakeSupabase(), {
      orderId: 'SQ_ORDER_1',
      value: 250,
      currency: 'USD',
      email: ' Buyer@Example.com ',
      cartItems: [{ id: 'kb-print-x', price: 250, quantity: 1 }],
      delivery: { firstName: 'Ana', countryCode: 'US' },
      attribution: { fbp: 'fb.1.111.222', fbc: 'fb.1.333.abc' },
    })

    const event = sentEvent(fetchMock)
    expect(event.event_name).toBe('Purchase')
    expect(event.event_id).toBe('fb_purchase_SQ_ORDER_1')
    expect(event.custom_data).toMatchObject({ value: 250, currency: 'USD' })
    expect(event.user_data.em).toEqual([sha('buyer@example.com')])
    expect(event.user_data.fbp).toBe('fb.1.111.222')
    expect(event.user_data.fbc).toBe('fb.1.333.abc')
  })

  it('loads cart, phone and attribution from the order row when not supplied (webhook path)', async () => {
    const fetchMock = mockFetch()
    await sendCapiPurchase(
      fakeSupabase({
        cart_items: [{ id: 'kb-print-y', price: 100, quantity: 2 }],
        customer_phone: '+15551234567',
        delivery_details: { countryCode: 'US', attribution: { fbp: 'fb.1.9.9' } },
      }),
      { orderId: 'SQ_ORDER_2', value: 200, currency: 'USD', email: 'a@b.co' }
    )

    const event = sentEvent(fetchMock)
    expect(event.event_id).toBe('fb_purchase_SQ_ORDER_2')
    expect(event.user_data.fbp).toBe('fb.1.9.9')
    expect(event.user_data.ph).toBeTruthy()
  })

  it('does nothing when the Conversions API is not configured', async () => {
    const fetchMock = mockFetch()
    await sendCapiPurchase(fakeSupabase(null, []), { orderId: 'o', value: 1, currency: 'USD' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
