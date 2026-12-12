import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { mapAnalyticsEventTypeToFacebookEventName } from '../facebook-capi/client'
import { formConversionKind, ga4EventName, metaEventName } from './event-names'

const ANALYTICS_SOURCE = fs.readFileSync(path.resolve(process.cwd(), 'public/analytics.js'), 'utf8')

type Call = unknown[]

/**
 * Runs the real, shipped public/analytics.js against a minimal browser stub so these tests cover
 * what visitors actually execute, not a copy of it.
 */
function loadAnalytics(options: { consent?: boolean; withGtag?: boolean } = {}) {
  const { consent = true, withGtag = true } = options
  const cookies = new Map<string, string>()
  if (consent) cookies.set('_kb_consent', 'true')

  const document = {
    get cookie() {
      return [...cookies].map(([k, v]) => `${k}=${v}`).join('; ')
    },
    set cookie(raw: string) {
      const [pair] = raw.split(';')
      const eq = pair.indexOf('=')
      cookies.set(pair.slice(0, eq), pair.slice(eq + 1))
    },
    referrer: '',
    title: 'Test page',
    readyState: 'complete',
    hidden: false,
    documentElement: { scrollHeight: 0 },
    addEventListener: () => {},
  }

  const fbq = vi.fn()
  const gtag = vi.fn()
  const fetchMock = vi.fn(() => Promise.resolve({ ok: true }))
  const window: Record<string, unknown> = {
    location: { pathname: '/artwork/prints/portraits/dreamer', search: '', origin: 'https://example.test' },
    history: { pushState: () => {}, replaceState: () => {} },
    screen: { width: 1280, height: 800 },
    innerHeight: 800,
    scrollY: 0,
    dataLayer: [] as Record<string, unknown>[],
    fbq,
    addEventListener: () => {},
    ...(withGtag ? { gtag } : {}),
  }

  const sandbox = {
    window,
    document,
    navigator: { userAgent: 'Mozilla/5.0 Chrome/150.0' },
    fetch: fetchMock,
    console: { log: () => {}, error: () => {} },
    URL,
    URLSearchParams,
    setTimeout,
    requestAnimationFrame: () => 0,
  }
  vm.runInNewContext(ANALYTICS_SOURCE, sandbox)

  // Ignore the automatic pageview fired on load; tests assert on the event they trigger.
  fbq.mockClear()
  gtag.mockClear()
  fetchMock.mockClear()
  ;(window.dataLayer as unknown[]).length = 0

  const api = window.KaderBolyAnalytics as {
    track: (type: string, data?: Record<string, unknown>) => void
  }
  const dataLayer = window.dataLayer as Record<string, unknown>[]
  return {
    track: api.track,
    dataLayer,
    fbq,
    gtag,
    fetchMock,
    fbqEvents: () => fbq.mock.calls as Call[],
    gtagEvents: () => gtag.mock.calls as Call[],
    postedPayload: () => {
      const init = (fetchMock.mock.calls as unknown as [string, { body: string }][])[0][1]
      return JSON.parse(init.body) as Record<string, unknown>
    },
  }
}

describe('event name tables', () => {
  it('uses the GA4 standard names, case-sensitive', () => {
    expect(ga4EventName('product_view')).toBe('view_item')
    expect(ga4EventName('add_to_cart')).toBe('add_to_cart')
    expect(ga4EventName('checkout')).toBe('begin_checkout')
    expect(ga4EventName('purchase')).toBe('purchase')
    expect(ga4EventName('form_submit', { form_name: 'contact' })).toBe('generate_lead')
    expect(ga4EventName('form_submit', { form_name: 'newsletter_footer' })).toBe('newsletter_signup')
    expect(ga4EventName('form_submit', { form_name: 'newsletter_popup' })).toBe('newsletter_signup')
  })

  it('uses the Meta standard names, case-sensitive', () => {
    expect(metaEventName('pageview')).toBe('PageView')
    expect(metaEventName('product_view')).toBe('ViewContent')
    expect(metaEventName('add_to_cart')).toBe('AddToCart')
    expect(metaEventName('checkout')).toBe('InitiateCheckout')
    expect(metaEventName('purchase')).toBe('Purchase')
    expect(metaEventName('form_submit', { form_name: 'contact' })).toBe('Lead')
    expect(metaEventName('form_submit', { form_name: 'newsletter_footer' })).toBe('CompleteRegistration')
  })

  it('does not treat unknown forms or events as conversions', () => {
    expect(formConversionKind('checkout_form')).toBeNull()
    expect(formConversionKind(undefined)).toBeNull()
    expect(ga4EventName('form_submit', { form_name: 'something_else' })).toBeNull()
    expect(metaEventName('form_submit')).toBeNull()
    expect(ga4EventName('time_on_page')).toBeNull()
    expect(metaEventName('cart_abandonment')).toBeNull()
  })

  it('keeps form conversions out of the server-side CAPI relay', () => {
    expect(mapAnalyticsEventTypeToFacebookEventName('form_submit')).toBeNull()
    expect(mapAnalyticsEventTypeToFacebookEventName('purchase')).toBe('Purchase')
  })
})

describe('public/analytics.js outbound events', () => {
  const productView = {
    product_id: 'dreamer',
    product_name: 'Dreamer',
    product_price: 195,
    product_category: 'Portraits',
    content_id: 'dreamer',
    content_type: 'product_group',
  }

  it('sends product views as view_item to the dataLayer and gtag, and ViewContent to Meta', () => {
    const a = loadAnalytics()
    a.track('product_view', productView)

    expect(a.dataLayer.map((e) => e.event)).toEqual(['view_item'])
    expect(a.dataLayer[0].ecommerce).toMatchObject({ currency: 'USD', value: 195 })
    expect(a.gtagEvents()[0].slice(0, 2)).toEqual(['event', 'view_item'])
    expect(a.fbqEvents()[0].slice(0, 2)).toEqual(['track', 'ViewContent'])
  })

  it('keeps the internal event type in first-party analytics', () => {
    const a = loadAnalytics()
    a.track('product_view', productView)
    expect(a.postedPayload().event_type).toBe('product_view')
  })

  it('sends checkout as begin_checkout / InitiateCheckout', () => {
    const a = loadAnalytics()
    a.track('checkout', {
      cart_value: 195,
      cart_items: [{ id: 'dreamer-1', name: 'Dreamer', price: 195, quantity: 1 }],
    })
    expect(a.dataLayer.map((e) => e.event)).toEqual(['begin_checkout'])
    expect(a.gtagEvents()[0].slice(0, 2)).toEqual(['event', 'begin_checkout'])
    expect(a.fbqEvents()[0].slice(0, 2)).toEqual(['track', 'InitiateCheckout'])
  })

  it('sends add_to_cart / AddToCart and shares one event_id with Meta and the server relay', () => {
    const a = loadAnalytics()
    a.track('add_to_cart', {
      product_id: 'dreamer',
      content_id: 'dreamer-canvas',
      product_name: 'Dreamer',
      product_price: 195,
      event_id: 'fb_addtocart_shared',
    })
    expect(a.dataLayer.map((e) => e.event)).toEqual(['add_to_cart'])
    expect(a.gtagEvents()[0].slice(0, 2)).toEqual(['event', 'add_to_cart'])
    const fb = a.fbqEvents()[0]
    expect(fb.slice(0, 2)).toEqual(['track', 'AddToCart'])
    expect(fb[3]).toEqual({ eventID: 'fb_addtocart_shared' })
    expect(a.postedPayload().event_id).toBe('fb_addtocart_shared')
  })

  it('generates an event_id for the pixel and sends the same one to the server relay', () => {
    const a = loadAnalytics()
    a.track('product_view', productView)
    const pixelEventId = (a.fbqEvents()[0][3] as { eventID: string }).eventID
    expect(pixelEventId).toMatch(/^fb_viewcontent_/)
    expect(a.postedPayload().event_id).toBe(pixelEventId)
  })

  it('maps the contact form to generate_lead / Lead without sending the form contents', () => {
    const a = loadAnalytics()
    a.track('form_submit', { form_name: 'contact', page_path: '/contact', email: 'a@b.co' })
    expect(a.dataLayer.map((e) => e.event)).toEqual(['generate_lead'])
    expect(a.gtagEvents()[0]).toEqual(['event', 'generate_lead', { form_name: 'contact' }])
    const fb = a.fbqEvents()[0]
    expect(fb.slice(0, 2)).toEqual(['track', 'Lead'])
    expect(fb[2]).toEqual({ content_name: 'contact' })
  })

  it('maps newsletter forms to newsletter_signup / CompleteRegistration', () => {
    for (const formName of ['newsletter_footer', 'newsletter_popup']) {
      const a = loadAnalytics()
      a.track('form_submit', { form_name: formName })
      expect(a.dataLayer.map((e) => e.event)).toEqual(['newsletter_signup'])
      expect(a.gtagEvents()[0].slice(0, 2)).toEqual(['event', 'newsletter_signup'])
      expect(a.fbqEvents()[0].slice(0, 2)).toEqual(['track', 'CompleteRegistration'])
    }
  })

  it('leaves unrelated form submits as plain form_submit with no GA4 or Meta conversion', () => {
    const a = loadAnalytics()
    a.track('form_submit', { form_name: 'wholesale_inquiry' })
    expect(a.dataLayer.map((e) => e.event)).toEqual(['form_submit'])
    expect(a.gtagEvents()).toEqual([])
    expect(a.fbqEvents()).toEqual([])
  })

  it('skips gtag when it is not installed, but still feeds the dataLayer and Meta', () => {
    const a = loadAnalytics({ withGtag: false })
    a.track('product_view', productView)
    expect(a.dataLayer.map((e) => e.event)).toEqual(['view_item'])
    expect(a.fbqEvents()[0].slice(0, 2)).toEqual(['track', 'ViewContent'])
  })

  it('sends nothing before consent', () => {
    const a = loadAnalytics({ consent: false })
    a.track('product_view', productView)
    expect(a.dataLayer).toEqual([])
    expect(a.gtagEvents()).toEqual([])
    expect(a.fbqEvents()).toEqual([])
    expect(a.fetchMock).not.toHaveBeenCalled()
  })

  it('agrees with the TypeScript tables for every event the script maps', () => {
    const cases: [string, Record<string, unknown>][] = [
      ['product_view', productView],
      ['add_to_cart', { product_id: 'x', product_price: 1 }],
      ['checkout', { cart_value: 1, cart_items: [] }],
      ['purchase', { order_id: 'o1', order_value: 1 }],
      ['form_submit', { form_name: 'contact' }],
      ['form_submit', { form_name: 'newsletter_footer' }],
      ['form_submit', { form_name: 'other' }],
    ]
    for (const [type, data] of cases) {
      const a = loadAnalytics()
      a.track(type, data)
      expect(a.dataLayer[0].event).toBe(ga4EventName(type, data) ?? type)
      expect((a.fbqEvents()[0] ?? [])[1] ?? null).toBe(metaEventName(type, data))
    }
  })
})
