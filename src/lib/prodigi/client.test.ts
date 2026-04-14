import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  prodigiCreateOrder,
  prodigiGetOrderActions,
  prodigiGetOrderById,
  ProdigiApiError,
} from './client'

describe('prodigiCreateOrder', () => {
  const prevKey = process.env.PRODIGI_API_KEY
  const prevEnv = process.env.PRODIGI_ENVIRONMENT

  beforeEach(() => {
    process.env.PRODIGI_API_KEY = 'test-key'
    process.env.PRODIGI_ENVIRONMENT = 'sandbox'
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (prevKey === undefined) delete process.env.PRODIGI_API_KEY
    else process.env.PRODIGI_API_KEY = prevKey
    if (prevEnv === undefined) delete process.env.PRODIGI_ENVIRONMENT
    else process.env.PRODIGI_ENVIRONMENT = prevEnv
  })

  it('throws ProdigiApiError on non-OK response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        text: async () =>
          JSON.stringify({ statusText: 'Bad', statusCode: 400, data: {} }),
      })
    )

    await expect(
      prodigiCreateOrder({
        merchantReference: 'm1',
        shippingMethod: 'Standard',
        idempotencyKey: 'i1',
        recipient: {
          name: 'T',
          address: {
            line1: '1',
            postalOrZipCode: '1',
            countryCode: 'US',
            townOrCity: 'C',
          },
        },
        items: [
          {
            sku: 'S',
            copies: 1,
            sizing: 'fillPrintArea',
            assets: [{ printArea: 'default', url: 'https://x.com/a.jpg' }],
          },
        ],
      })
    ).rejects.toThrow(ProdigiApiError)
  })

  it('returns parsed body on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            outcome: 'Created',
            order: { id: 'ord_1', status: { stage: 'InProgress' } },
          }),
      })
    )

    const res = await prodigiCreateOrder({
      shippingMethod: 'Budget',
      idempotencyKey: 'k',
      recipient: {
        name: 'T',
        address: {
          line1: '1',
          postalOrZipCode: '1',
          countryCode: 'US',
          townOrCity: 'C',
        },
      },
      items: [
        {
          sku: 'S',
          copies: 1,
          sizing: 'fillPrintArea',
          assets: [{ printArea: 'default', url: 'https://x.com/a.jpg' }],
        },
      ],
    })

    expect(res.outcome).toBe('Created')
    expect(res.order?.id).toBe('ord_1')
  })
})

describe('prodigiGetOrderById', () => {
  const prevKey = process.env.PRODIGI_API_KEY

  beforeEach(() => {
    process.env.PRODIGI_API_KEY = 'key'
    process.env.PRODIGI_ENVIRONMENT = 'sandbox'
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (prevKey === undefined) delete process.env.PRODIGI_API_KEY
    else process.env.PRODIGI_API_KEY = prevKey
  })

  it('GETs order by id', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({ outcome: 'Ok', order: { id: 'ord_x', status: { stage: 'Complete' } } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await prodigiGetOrderById('ord_x')
    expect(res.outcome).toBe('Ok')
    expect(res.order?.id).toBe('ord_x')
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/v4.0/Orders/ord_x'),
      expect.objectContaining({ method: 'GET' })
    )
  })
})

describe('prodigiGetOrderActions', () => {
  const prevKey = process.env.PRODIGI_API_KEY

  beforeEach(() => {
    process.env.PRODIGI_API_KEY = 'key'
    process.env.PRODIGI_ENVIRONMENT = 'sandbox'
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (prevKey === undefined) delete process.env.PRODIGI_API_KEY
    else process.env.PRODIGI_API_KEY = prevKey
  })

  it('GETs actions for order', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          outcome: 'Ok',
          cancel: { isAvailable: 'Yes' },
          changeShippingMethod: { isAvailable: 'No' },
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await prodigiGetOrderActions('ord_x')
    expect(res.outcome).toBe('Ok')
    expect(res.cancel?.isAvailable).toBe('Yes')
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/v4.0/Orders/ord_x/actions'),
      expect.objectContaining({ method: 'GET' })
    )
  })
})
