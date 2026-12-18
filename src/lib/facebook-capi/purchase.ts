import type { SupabaseClient } from '@supabase/supabase-js'
import { sendFacebookCapiEvent } from './client'
import { loadFacebookCapiConfig } from './config'
import { buildFacebookEventId } from '@/lib/tracking/facebook-event-id'
import { buildFacebookContents, parseCommerceLines } from '@/lib/tracking/facebook-content'
import { parseMetaAttribution, type MetaAttribution } from '@/lib/tracking/meta-attribution'

/** The subset of the order's delivery snapshot Meta uses for matching (hashed by the client). */
export interface CapiDeliveryDetails {
  firstName?: string
  lastName?: string
  phone?: string
  city?: string
  state?: string
  zip?: string
  countryCode?: string
  attribution?: unknown
}

export interface CapiPurchaseInput {
  /** Square order id; the event id is `fb_purchase_<orderId>`, same as the browser pixel. */
  orderId: string
  value: number
  currency: string
  email?: string | null
  /** Cart snapshot; loaded from the order row when omitted. */
  cartItems?: unknown
  /** Delivery details (name, phone, address); loaded from the order row when omitted. */
  delivery?: CapiDeliveryDetails | null
  /** Meta browser ids captured at checkout; read from `delivery.attribution` when omitted. */
  attribution?: MetaAttribution | null
  /** Used only when the cart snapshot has no catalog ids (e.g. Square line item ids). */
  fallbackContentIds?: string[]
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/**
 * Server-side Meta Purchase. Sent from the checkout route when the card is charged, and again from
 * the Square webhook as a backup; Meta de-duplicates on the shared event name + event_id, and the
 * browser pixel on /checkout/success uses the same id. Never throws.
 */
export async function sendCapiPurchase(
  supabase: SupabaseClient,
  input: CapiPurchaseInput
): Promise<void> {
  try {
    const config = await loadFacebookCapiConfig(supabase)
    if (!config) return

    let cartItems = input.cartItems
    let delivery = input.delivery ?? null
    let phone: string | null = null
    if (cartItems === undefined || delivery === null) {
      const { data: orderRow } = await supabase
        .from('orders')
        .select('cart_items, customer_phone, delivery_details')
        .eq('square_order_id', input.orderId)
        .maybeSingle()
      if (cartItems === undefined) cartItems = orderRow?.cart_items
      if (delivery === null && orderRow?.delivery_details && typeof orderRow.delivery_details === 'object') {
        delivery = orderRow.delivery_details as CapiDeliveryDetails
      }
      phone = str(orderRow?.customer_phone)
    }

    const attribution = input.attribution ?? parseMetaAttribution(delivery)
    const built = buildFacebookContents(parseCommerceLines(cartItems))
    const contentIds = built?.content_ids ?? input.fallbackContentIds ?? []
    const d: CapiDeliveryDetails = delivery ?? {}

    const result = await sendFacebookCapiEvent(config, {
      eventName: 'Purchase',
      eventId: buildFacebookEventId('Purchase', input.orderId),
      actionSource: 'website',
      eventSourceUrl: process.env.NEXT_PUBLIC_SITE_URL
        ? `${process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/checkout/success`
        : undefined,
      customData: {
        value: input.value,
        currency: input.currency,
        ...(contentIds.length ? { content_ids: contentIds } : {}),
        ...(built
          ? { contents: built.contents, content_type: built.content_type, num_items: built.num_items }
          : {}),
      },
      userData: {
        email: input.email || null,
        phone: str(d.phone) || phone,
        firstName: str(d.firstName),
        lastName: str(d.lastName),
        country: str(d.countryCode),
        city: str(d.city),
        state: str(d.state),
        zip: str(d.zip),
        fbp: attribution?.fbp ?? null,
        fbc: attribution?.fbc ?? null,
        clientIpAddress: attribution?.ip ?? null,
        clientUserAgent: attribution?.userAgent ?? null,
      },
    })

    if (!result.success) {
      console.error('[Facebook CAPI] Purchase failed:', result.error)
    }
  } catch (error) {
    console.error('[Facebook CAPI] Purchase relay error:', error)
  }
}
