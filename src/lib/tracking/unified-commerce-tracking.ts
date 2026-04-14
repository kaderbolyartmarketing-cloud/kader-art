'use client'

import {
  trackAddToCart as pixelAddToCart,
  trackInitiateCheckout,
} from '@/components/tracking-scripts'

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
  window.KaderBolyAnalytics?.trackAddToCart(payload)
  const qty = payload.product_quantity ?? 1
  const lineValue = Number(payload.product_price) * qty
  pixelAddToCart(String(payload.product_id), String(payload.product_name), lineValue)
}

/** Same as unifiedTrackAddToCart — cart drawer / checkout flows. */
export function unifiedTrackCheckout(
  payload: Record<string, unknown> & { cart_value: number; cart_items: unknown[] },
  itemCount: number
): void {
  if (typeof window === 'undefined') return
  window.KaderBolyAnalytics?.trackCheckout(payload)
  trackInitiateCheckout(payload.cart_value, itemCount)
}
