import { describe, expect, it } from 'vitest'
import { loadAnalytics } from './analytics-harness'
import { mapAnalyticsEventTypeToFacebookEventName } from '../facebook-capi/client'
import { formConversionKind, ga4EventName, metaEventName } from './event-names'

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

  it('adds inquiry_type to generate_lead and reuses the form event_id as the pixel eventID', () => {
    const a = loadAnalytics()
    a.track('form_submit', {
      form_name: 'contact',
      event_id: 'fb_lead_123_abc',
      inquiry_type: 'studio-tour',
    })
    expect(a.gtagEvents()[0]).toEqual([
      'event',
      'generate_lead',
      { form_name: 'contact', inquiry_type: 'studio-tour' },
    ])
    expect(a.fbqEvents()[0]).toEqual([
      'track',
      'Lead',
      { content_name: 'contact' },
      { eventID: 'fb_lead_123_abc' },
    ])
    expect(a.postedPayload().event_id).toBe('fb_lead_123_abc')
  })

  it('does not send inquiry_type on newsletter_signup', () => {
    const a = loadAnalytics()
    a.track('form_submit', { form_name: 'newsletter_footer', inquiry_type: 'sales' })
    expect(a.gtagEvents()[0]).toEqual(['event', 'newsletter_signup', { form_name: 'newsletter_footer' }])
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
