import { describe, expect, it } from 'vitest'
import { buildFacebookEventId } from './facebook-event-id'
import { mapAnalyticsEventTypeToFacebookEventName } from '../facebook-capi/client'

describe('buildFacebookEventId', () => {
  it('is deterministic when seed is provided', () => {
    expect(buildFacebookEventId('Purchase', 'order_abc')).toBe('fb_purchase_order_abc')
    expect(buildFacebookEventId('Purchase', 'order_abc')).toBe('fb_purchase_order_abc')
  })

  it('normalizes event name segment', () => {
    expect(buildFacebookEventId('PageView', 'x')).toBe('fb_pageview_x')
  })
})

describe('mapAnalyticsEventTypeToFacebookEventName', () => {
  it('maps core funnel types', () => {
    expect(mapAnalyticsEventTypeToFacebookEventName('pageview')).toBe('PageView')
    expect(mapAnalyticsEventTypeToFacebookEventName('product_view')).toBe('ViewContent')
    expect(mapAnalyticsEventTypeToFacebookEventName('add_to_cart')).toBe('AddToCart')
    expect(mapAnalyticsEventTypeToFacebookEventName('checkout')).toBe('InitiateCheckout')
    expect(mapAnalyticsEventTypeToFacebookEventName('purchase')).toBe('Purchase')
    expect(mapAnalyticsEventTypeToFacebookEventName('unknown')).toBeNull()
  })
})
