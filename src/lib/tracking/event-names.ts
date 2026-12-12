/**
 * Outbound event names for GA4 and the Meta Pixel / Conversions API.
 *
 * First-party analytics (`analytics_events.event_type`) keeps its own internal names
 * (`product_view`, `checkout`, ...). Only what we send to Google and Meta uses the platform
 * standard names, because GA4 ecommerce reports and Meta optimisation only recognise the exact,
 * case-sensitive spelling.
 *
 * `public/analytics.js` mirrors these tables (it is plain browser JS and cannot import this file).
 * `event-names.test.ts` runs the shipped script and fails if the two drift apart.
 */

export const GA4_EVENT = {
  viewItem: 'view_item',
  addToCart: 'add_to_cart',
  beginCheckout: 'begin_checkout',
  purchase: 'purchase',
  generateLead: 'generate_lead',
  /** Custom event: GA4 has no recommended newsletter event. */
  newsletterSignup: 'newsletter_signup',
} as const

export const META_EVENT = {
  pageView: 'PageView',
  viewContent: 'ViewContent',
  addToCart: 'AddToCart',
  initiateCheckout: 'InitiateCheckout',
  purchase: 'Purchase',
  lead: 'Lead',
  completeRegistration: 'CompleteRegistration',
} as const

export type FormConversionKind = 'lead' | 'newsletter'

/** Classifies a `form_name` passed to `trackFormConversion`. Unknown forms are not conversions. */
export function formConversionKind(formName: unknown): FormConversionKind | null {
  if (typeof formName !== 'string') return null
  const name = formName.trim().toLowerCase()
  if (name === 'contact') return 'lead'
  if (name.startsWith('newsletter')) return 'newsletter'
  return null
}

/** GA4 event name for an internal event type, or null when it has no GA4 counterpart. */
export function ga4EventName(
  eventType: string,
  eventData?: { form_name?: unknown }
): string | null {
  switch (eventType) {
    case 'product_view':
      return GA4_EVENT.viewItem
    case 'add_to_cart':
      return GA4_EVENT.addToCart
    case 'checkout':
      return GA4_EVENT.beginCheckout
    case 'purchase':
      return GA4_EVENT.purchase
    case 'form_submit': {
      const kind = formConversionKind(eventData?.form_name)
      if (kind === 'lead') return GA4_EVENT.generateLead
      if (kind === 'newsletter') return GA4_EVENT.newsletterSignup
      return null
    }
    default:
      return null
  }
}

/** Meta event name for an internal event type, or null when it has no Meta counterpart. */
export function metaEventName(
  eventType: string,
  eventData?: { form_name?: unknown }
): string | null {
  switch (eventType) {
    case 'pageview':
      return META_EVENT.pageView
    case 'product_view':
      return META_EVENT.viewContent
    case 'add_to_cart':
      return META_EVENT.addToCart
    case 'checkout':
      return META_EVENT.initiateCheckout
    case 'purchase':
      return META_EVENT.purchase
    case 'form_submit': {
      const kind = formConversionKind(eventData?.form_name)
      if (kind === 'lead') return META_EVENT.lead
      if (kind === 'newsletter') return META_EVENT.completeRegistration
      return null
    }
    default:
      return null
  }
}
