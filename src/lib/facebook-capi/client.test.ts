import crypto from 'crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendFacebookCapiEvent } from './client'

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex')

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

describe('sendFacebookCapiEvent user_data', () => {
  it('sends fbp/fbc verbatim and hashes PII fields', async () => {
    const fetchMock = mockFetch()
    const res = await sendFacebookCapiEvent(
      { pixelId: '123', accessToken: 'tok' },
      {
        eventName: 'Purchase',
        eventId: 'e1',
        userData: {
          email: ' Jane@Example.com ',
          country: 'US',
          city: 'New York',
          state: 'NY',
          zip: '10001-1234',
          fbp: 'fb.1.111.222',
          fbc: 'fb.1.333.abc',
          clientIpAddress: '1.2.3.4',
        },
      }
    )
    expect(res.success).toBe(true)
    const ud = sentEvent(fetchMock).user_data
    expect(ud.fbp).toBe('fb.1.111.222')
    expect(ud.fbc).toBe('fb.1.333.abc')
    expect(ud.em).toEqual([sha('jane@example.com')])
    expect(ud.country).toEqual([sha('us')])
    expect(ud.ct).toEqual([sha('newyork')])
    expect(ud.st).toEqual([sha('ny')])
    expect(ud.zp).toEqual([sha('10001')])
    expect(ud.client_ip_address).toBe('1.2.3.4')
  })

  it('omits empty identifiers and does not call Graph without credentials', async () => {
    const fetchMock = mockFetch()
    await sendFacebookCapiEvent(
      { pixelId: '123', accessToken: 'tok' },
      { eventName: 'PageView', eventId: 'e2', userData: { fbp: '  ', fbc: null } }
    )
    expect(sentEvent(fetchMock).user_data).toBeUndefined()

    const none = mockFetch()
    const res = await sendFacebookCapiEvent(
      { pixelId: '', accessToken: '' },
      { eventName: 'PageView', eventId: 'e3' }
    )
    expect(res).toEqual({ success: false, error: 'facebook_capi_not_configured' })
    expect(none).not.toHaveBeenCalled()
  })

  it('passes an abort signal and reports transport failures instead of throwing', async () => {
    const fn = vi.fn(async () => {
      throw new Error('timeout')
    })
    vi.stubGlobal('fetch', fn)
    const res = await sendFacebookCapiEvent(
      { pixelId: '123', accessToken: 'tok', timeoutMs: 50 },
      { eventName: 'PageView', eventId: 'e4' }
    )
    expect(res).toEqual({ success: false, error: 'timeout' })
    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })
})
