'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Script from 'next/script'
import { buildFacebookEventId } from '@/lib/tracking/facebook-event-id'
import { buildFacebookContents, type CommerceLine } from '@/lib/tracking/facebook-content'
import { ga4ItemsFromLines, sendGa4Event } from '@/lib/tracking/ga4'
import { debugLog } from '@/lib/tracking/debug'

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
    fbq?: (...args: unknown[]) => void
  }
}

interface TrackingScriptsProps {
  gtmContainerId?: string
  facebookPixelId?: string
  /** Trusted HTML from site_settings; appended after GTM/FB on public pages only. */
  customTrackingHtml?: string
}

function mountCustomTrackingHtml(html: string): () => void {
  const host = document.createElement('div')
  host.setAttribute('data-kader-custom-tracking', '1')
  const tpl = document.createElement('template')
  tpl.innerHTML = html.trim()

  const appendClonedElement = (el: Element) => {
    if (el.tagName === 'SCRIPT') {
      const old = el as HTMLScriptElement
      const script = document.createElement('script')
      for (const attr of Array.from(old.attributes)) {
        script.setAttribute(attr.name, attr.value)
      }
      script.textContent = old.textContent
      host.appendChild(script)
    } else {
      host.appendChild(el.cloneNode(true))
    }
  }

  tpl.content.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent?.trim()) {
        host.appendChild(node.cloneNode(true))
      }
      return
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      appendClonedElement(node as Element)
    }
  })

  document.body.appendChild(host)
  return () => {
    host.remove()
  }
}

/**
 * A `G-` id is a GA4 measurement id (Google tag), not a GTM container. It loads through the same
 * snippet, but it only acts on gtag() commands: plain `dataLayer.push({event: ...})` objects are
 * ignored. The standard gtag.js snippet defines `window.gtag`; this loader does not, so without
 * the shim every ecommerce event is dropped and GA4 only ever sees the automatic page_view.
 */
function isGoogleTagId(id: string): boolean {
  return /^G-/i.test(id.trim())
}

// Must push `arguments` (not an array): gtag.js only recognises Arguments objects as commands.
const GTAG_SHIM = `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};`

export default function TrackingScripts({
  gtmContainerId,
  facebookPixelId,
  customTrackingHtml,
}: TrackingScriptsProps) {
  const pathname = usePathname()

  const isAdminPage = pathname?.startsWith('/admin')

  useEffect(() => {
    if (!isAdminPage && gtmContainerId && typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || []
      window.dataLayer.push({
        event: 'pageview',
        page: pathname,
      })
    }

    // Facebook PageView is emitted from public/analytics.js with a shared event_id for CAPI dedupe.
  }, [pathname, gtmContainerId, isAdminPage])

  useEffect(() => {
    if (isAdminPage || !customTrackingHtml?.trim()) return
    return mountCustomTrackingHtml(customTrackingHtml)
  }, [customTrackingHtml, isAdminPage])

  if (isAdminPage) {
    return null
  }

  return (
    <>
      {gtmContainerId && (
        <>
          <Script
            id="gtm-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                ${isGoogleTagId(gtmContainerId) ? GTAG_SHIM : ''}
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${gtmContainerId}');
              `,
            }}
          />

          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmContainerId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        </>
      )}

      {facebookPixelId && (
        <Script
          id="facebook-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${facebookPixelId}');
            `,
          }}
        />
      )}
    </>
  )
}

export function trackEvent(
  eventName: string,
  data?: Record<string, unknown>,
  eventId?: string
) {
  if (typeof window === 'undefined') return

  // Pixel only. The GA4 / dataLayer events (add_to_cart, begin_checkout) are pushed once, with
  // standard names and ecommerce payloads, by public/analytics.js. Pushing the Meta-cased name
  // here too would reach GTM as a second, non-standard event.
  if (typeof window.fbq === 'function') {
    if (eventId) {
      window.fbq('track', eventName, data || {}, { eventID: eventId })
    } else {
      window.fbq('track', eventName, data || {})
    }
    debugLog({ channel: 'meta-pixel', name: eventName, params: data, eventId })
  } else {
    debugLog({
      channel: 'meta-pixel',
      name: eventName,
      eventId,
      sent: false,
      note: 'window.fbq is not defined (pixel id missing or script not loaded yet)',
    })
  }
}

export function trackPurchase(
  orderId: string,
  value: number,
  currency: string = 'USD',
  lines?: CommerceLine[]
) {
  const eventId = buildFacebookEventId('Purchase', orderId)
  if (typeof window === 'undefined') return

  if (window.dataLayer) {
    window.dataLayer.push({
      event: 'purchase',
      ecommerce: {
        transaction_id: orderId,
        value,
        currency,
      },
    })
    debugLog({ channel: 'datalayer', name: 'purchase', params: { transaction_id: orderId, value, currency } })
  }

  // Raw-gtag installs only (no-op when GTM handles the dataLayer push above).
  sendGa4Event('purchase', {
    transaction_id: orderId,
    value,
    currency,
    items: lines ? ga4ItemsFromLines(lines) : [],
  })

  if (typeof window.fbq === 'function') {
    const built = lines ? buildFacebookContents(lines) : null
    const params = {
      value,
      currency,
      ...(built
        ? {
            content_ids: built.content_ids,
            contents: built.contents,
            content_type: built.content_type,
            num_items: built.num_items,
          }
        : {}),
    }
    window.fbq('track', 'Purchase', params, { eventID: eventId })
    debugLog({ channel: 'meta-pixel', name: 'Purchase', params, eventId })
  } else {
    debugLog({
      channel: 'meta-pixel',
      name: 'Purchase',
      eventId,
      sent: false,
      note: 'window.fbq is not defined (pixel id missing or script not loaded yet)',
    })
  }
}

export function trackAddToCart(
  productId: string,
  productName: string,
  price: number,
  eventId?: string,
  /** Feed-aligned catalog id; falls back to the cart item id for legacy carts. */
  contentId?: string
) {
  const id = eventId ?? buildFacebookEventId('AddToCart')
  trackEvent(
    'AddToCart',
    {
      content_ids: [contentId || productId],
      content_type: 'product',
      content_name: productName,
      value: price,
      currency: 'USD',
    },
    id
  )
}

export function trackInitiateCheckout(
  value: number,
  items: number,
  eventId?: string,
  lines?: CommerceLine[]
) {
  const id = eventId ?? buildFacebookEventId('InitiateCheckout')
  const built = lines ? buildFacebookContents(lines) : null
  trackEvent(
    'InitiateCheckout',
    {
      value,
      num_items: items,
      currency: 'USD',
      ...(built
        ? {
            content_ids: built.content_ids,
            contents: built.contents,
            content_type: built.content_type,
          }
        : {}),
    },
    id
  )
}
