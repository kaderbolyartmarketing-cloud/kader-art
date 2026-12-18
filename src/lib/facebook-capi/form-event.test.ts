import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { acceptClientEventId, sendCapiFormEvent } from './form-event'

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex')

const supabase = {
  from: () => ({
    select: () => ({
      in: async () => ({
        data: [
          { setting_key: 'facebook_pixel_id', setting_value: '123' },
          { setting_key: 'facebook_capi_access_token', setting_value: 'tok' },
        ],
        error: null,
      }),
    }),
  }),
} as unknown as SupabaseClient

function fakeRequest(cookies: Record<string, string>, headers: Record<string, string>) {
  return {
    cookies: { get: (name: string) => (name in cookies ? { value: cookies[name] } : undefined) },
    headers: { get: (name: string) => headers[name] ?? null },
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('acceptClientEventId', () => {
  it('keeps a browser id built for the same event', () => {
    expect(acceptClientEventId('Lead', 'fb_lead_1765000000000_ab12cd34')).toBe('fb_lead_1765000000000_ab12cd34')
    expect(acceptClientEventId('CompleteRegistration', 'fb_completeregistration_1_x')).toBe(
      'fb_completeregistration_1_x'
    )
  })

  it('replaces ids for another event, malformed ids and missing ids', () => {
    expect(acceptClientEventId('Lead', 'fb_purchase_1')).toMatch(/^fb_lead_\d+_/)
    expect(acceptClientEventId('Lead', 'fb_lead_<script>')).toMatch(/^fb_lead_\d+_/)
    expect(acceptClientEventId('Lead', undefined)).toMatch(/^fb_lead_\d+_/)
  })
})

describe('sendCapiFormEvent', () => {
  it('sends Lead with the browser event id, hashed email, raw fbp/fbc, IP and user agent', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await sendCapiFormEvent(
      supabase,
      fakeRequest(
        { _fbp: 'fb.1.111.222', _fbc: 'fb.1.333.abc' },
        { 'x-forwarded-for': '1.2.3.4, 10.0.0.1', 'user-agent': 'UA', referer: 'https://kaderbolyart.com/contact' }
      ),
      {
        eventName: 'Lead',
        eventId: 'fb_lead_1_abc',
        email: ' Visitor@Example.com',
        firstName: 'Ana',
        contentName: 'contact',
      }
    )

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const event = JSON.parse(String(init.body)).data[0]
    expect(event).toMatchObject({
      event_name: 'Lead',
      event_id: 'fb_lead_1_abc',
      action_source: 'website',
      event_source_url: 'https://kaderbolyart.com/contact',
      custom_data: { content_name: 'contact' },
    })
    expect(event.user_data.em).toEqual([sha('visitor@example.com')])
    expect(event.user_data.fbp).toBe('fb.1.111.222')
    expect(event.user_data.fbc).toBe('fb.1.333.abc')
    expect(event.user_data.client_ip_address).toBe('1.2.3.4')
    expect(event.user_data.client_user_agent).toBe('UA')
  })
})
