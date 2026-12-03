'use client'

import {
  trackAddToCart as pixelAddToCart,
  trackInitiateCheckout,
} from '@/components/tracking-scripts'
import { buildFacebookEventId } from '@/lib/tracking/facebook-event-id'
import { parseCommerceLines } from '@/lib/tracking/facebook-content'

/**
 * Fires first-party analytics (Supabase via /api/analytics/track) and marketing
 * pixels (GTM / Facebook) together. Admin dashboards read only first-party data.
 */
export function unifiedTrackAddToCart(payload: {
  product_id: string
  product_name: string
  product_price: number
  product_quantity?: number
  cart_value: number
  [key: string]: unknown
}): void {
  if (typeof window === 'undefined') return
  const eventId = buildFacebookEventId('AddToCart')
  window.KaderBolyAnalytics?.trackAddToCart({
    ...payload,
    event_id: eventId,
  })
  const qty = payload.product_quantity ?? 1
  const lineValue = Number(payload.product_price) * qty
  pixelAddToCart(
    String(payload.product_id),
    String(payload.product_name),
    lineValue,
    eventId,
    typeof payload.content_id === 'string' ? payload.content_id : undefined
  )
}

/** Same as unifiedTrackAddToCart — cart drawer / checkout flows. */
export function unifiedTrackCheckout(
  payload: Record<string, unknown> & { cart_value: number; cart_items: unknown[] },
  itemCount: number
): void {
  if (typeof window === 'undefined') return
  const eventId = buildFacebookEventId('InitiateCheckout')
  window.KaderBolyAnalytics?.trackCheckout({
    ...payload,
    event_id: eventId,
  })
  trackInitiateCheckout(
    payload.cart_value,
    itemCount,
    eventId,
    parseCommerceLines(payload.cart_items)
  )
}
