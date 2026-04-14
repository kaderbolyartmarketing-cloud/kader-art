import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

const mockFrom = vi.fn()

vi.mock('../supabase/service', () => ({
  createServiceClient: vi.fn(() => ({ from: mockFrom })),
}))

vi.mock('./client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./client')>()
  return {
    ...actual,
    prodigiCreateOrder: vi.fn(),
  }
})

import { prodigiCreateOrder } from './client'
import { submitProdigiFulfillment } from './fulfillment'

describe('submitProdigiFulfillment', () => {
  const prevKey = process.env.PRODIGI_API_KEY
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  beforeEach(() => {
    vi.clearAllMocks()
    process.env.PRODIGI_API_KEY = 'pk'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service'
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
  })

  afterEach(() => {
    if (prevKey === undefined) delete process.env.PRODIGI_API_KEY
    else process.env.PRODIGI_API_KEY = prevKey
    if (prevService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevService
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
  })

  it('returns skipped when no cart lines resolve to a mapping', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'variant_fulfillment_mappings') {
        return {
          select: () => ({
            in: () => ({
              eq: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        }
      }
      if (table === 'prodigi_orders') {
        return {
          upsert: () => Promise.resolve({ error: null }),
        }
      }
      return {}
    })

    const res = await submitProdigiFulfillment({
      squareOrderId: 'sq_nomatch',
      cartItems: [
        {
          id: 'c1',
          name: 'X',
          price: 10,
          quantity: 1,
          variantId: 'unknown-variant',
          assetUrl: 'https://a.com/1.jpg',
        },
      ],
    })

    expect(res.ok).toBe(true)
    expect(res.skipped).toBe(true)
    expect(res.reason).toBe('no_mapped_print_lines')
    expect(vi.mocked(prodigiCreateOrder)).not.toHaveBeenCalled()
  })

  it('returns early with prodigi order id when already submitted', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'variant_fulfillment_mappings') {
        return {
          select: () => ({
            in: () => ({
              eq: () =>
                Promise.resolve({
                  data: [
                    {
                      variant_id: 'v1',
                      prodigi_sku: 'SKU-1',
                      shipping_method: 'Standard',
                      sizing: 'fillPrintArea',
                      attributes: {},
                      asset_print_area: 'default',
                    },
                  ],
                  error: null,
                }),
            }),
          }),
        }
      }
      if (table === 'prodigi_orders') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () =>
                Promise.resolve({
                  data: {
                    status: 'submitted',
                    prodigi_order_id: 'ord_already',
                    retry_count: 0,
                  },
                  error: null,
                }),
            }),
          }),
        }
      }
      return {}
    })

    const res = await submitProdigiFulfillment({
      squareOrderId: 'sq_done',
      cartItems: [
        {
          id: 'c1',
          name: 'Print',
          price: 20,
          quantity: 1,
          variantId: 'v1',
          assetUrl: 'https://a.com/p.jpg',
        },
      ],
    })

    expect(res.ok).toBe(true)
    expect(res.prodigiOrderId).toBe('ord_already')
    expect(vi.mocked(prodigiCreateOrder)).not.toHaveBeenCalled()
  })

  it('calls Prodigi API once on successful submit', async () => {
    vi.mocked(prodigiCreateOrder).mockResolvedValue({
      outcome: 'Created',
      order: { id: 'ord_new', status: { stage: 'InProgress' } },
    })

    const mockUpdate = vi.fn().mockReturnValue({
      eq: () => Promise.resolve({ error: null }),
    })
    const mockUpsert = vi.fn().mockResolvedValue({ error: null })

    mockFrom.mockImplementation((table: string) => {
      if (table === 'variant_fulfillment_mappings') {
        return {
          select: () => ({
            in: () => ({
              eq: () =>
                Promise.resolve({
                  data: [
                    {
                      variant_id: 'v1',
                      prodigi_sku: 'SKU-1',
                      shipping_method: 'Standard',
                      sizing: 'fillPrintArea',
                      attributes: {},
                      asset_print_area: 'default',
                    },
                  ],
                  error: null,
                }),
            }),
          }),
        }
      }
      if (table === 'prodigi_orders') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () => Promise.resolve({ data: null, error: null }),
            }),
          }),
          upsert: mockUpsert,
          update: mockUpdate,
        }
      }
      return {}
    })

    const res = await submitProdigiFulfillment({
      squareOrderId: 'sq_new',
      deliveryDetails: {
        address: '1 Main St',
        city: 'Austin',
        zip: '78701',
        state: 'TX',
        countryCode: 'US',
      },
      cartItems: [
        {
          id: 'c1',
          name: 'Print',
          price: 20,
          quantity: 1,
          variantId: 'v1',
          assetUrl: 'https://a.com/p.jpg',
        },
      ],
    })

    expect(res.ok).toBe(true)
    expect(res.prodigiOrderId).toBe('ord_new')
    expect(vi.mocked(prodigiCreateOrder)).toHaveBeenCalledTimes(1)
    expect(mockUpsert).toHaveBeenCalled()
    expect(mockUpdate).toHaveBeenCalled()
  })
})
