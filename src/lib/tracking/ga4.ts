/**
 * GA4 delivery when the agency's raw gtag.js snippet (G-XXXX) is installed via the admin
 * "custom tracking HTML" setting instead of a GTM container.
 *
 * gtag.js ignores plain `dataLayer.push({event: ...})` objects, so ecommerce events must be sent
 * with `gtag('event', ...)`. When a GTM container is present it already consumes the dataLayer
 * pushes, so we skip gtag here to avoid double counting. Keep in sync with `pushToGtag` in
 * `public/analytics.js`.
 */

import type { CommerceLine } from './facebook-content'
import { resolveContentId } from './facebook-content'
import { debugLog } from './debug'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    google_tag_manager?: Record<string, unknown>
  }
}

export type Ga4Item = {
  item_id: string
  item_name?: string
  item_category?: string
  price: number
  quantity: number
}

/** True when raw gtag is available and no GTM container is handling the dataLayer. */
export function shouldSendViaGtag(): boolean {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return false
  const gtm = window.google_tag_manager
  if (gtm && Object.keys(gtm).some((k) => k.startsWith('GTM-'))) return false
  return true
}

export function sendGa4Event(name: string, params: Record<string, unknown>): void {
  if (!shouldSendViaGtag()) {
    debugLog({
      channel: 'ga4',
      name,
      params,
      sent: false,
      note: 'window.gtag is not defined, or a GTM container handles the dataLayer event itself',
    })
    return
  }
  window.gtag?.('event', name, params)
  debugLog({ channel: 'ga4', name, params })
}

export function ga4ItemsFromLines(
  lines: (CommerceLine & { name?: string | null })[]
): Ga4Item[] {
  const items: Ga4Item[] = []
  for (const line of lines) {
    const id = resolveContentId(line)
    if (!id) continue
    const price = Number(line.price)
    const quantity = Number(line.quantity)
    items.push({
      item_id: id,
      ...(line.name ? { item_name: String(line.name) } : {}),
      price: Number.isFinite(price) ? price : 0,
      quantity: Number.isFinite(quantity) && quantity >= 1 ? Math.round(quantity) : 1,
    })
  }
  return items
}
