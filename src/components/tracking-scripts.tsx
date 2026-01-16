'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Script from 'next/script'

interface TrackingScriptsProps {
  gtmContainerId?: string
  facebookPixelId?: string
}

export default function TrackingScripts({ gtmContainerId, facebookPixelId }: TrackingScriptsProps) {
  const pathname = usePathname()
  
  // Don't load on admin pages
  const isAdminPage = pathname?.startsWith('/admin')
  
  useEffect(() => {
    // Track page views when route changes (GTM dataLayer)
    if (!isAdminPage && gtmContainerId && typeof window !== 'undefined') {
      // @ts-expect-error - GTM dataLayer is added dynamically
      window.dataLayer = window.dataLayer || []
      // @ts-expect-error - GTM dataLayer is added dynamically
      window.dataLayer.push({
        event: 'pageview',
        page: pathname,
      })
    }

    // Track Facebook Pixel page view
    if (!isAdminPage && facebookPixelId && typeof window !== 'undefined') {
      // @ts-expect-error - fbq is added by Facebook Pixel script
      if (typeof window.fbq === 'function') {
        // @ts-expect-error - fbq is added by Facebook Pixel script
        window.fbq('track', 'PageView')
      }
    }
  }, [pathname, gtmContainerId, facebookPixelId, isAdminPage])

  // Don't render anything on admin pages
  if (isAdminPage) {
    return null
  }

  return (
    <>
      {/* Google Tag Manager */}
      {gtmContainerId && (
        <>
          {/* GTM Script */}
          <Script
            id="gtm-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${gtmContainerId}');
              `,
            }}
          />
          
          {/* GTM noscript iframe */}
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

      {/* Facebook Pixel */}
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
              fbq('track', 'PageView');
            `,
          }}
        />
      )}
    </>
  )
}

// Helper function to track custom events
export function trackEvent(eventName: string, data?: Record<string, unknown>) {
  if (typeof window === 'undefined') return

  // GTM dataLayer
  // @ts-expect-error - GTM dataLayer is added dynamically
  if (window.dataLayer) {
    // @ts-expect-error - GTM dataLayer is added dynamically
    window.dataLayer.push({
      event: eventName,
      ...data,
    })
  }

  // Facebook Pixel
  // @ts-expect-error - fbq is added by Facebook Pixel script
  if (typeof window.fbq === 'function') {
    // @ts-expect-error - fbq is added by Facebook Pixel script
    window.fbq('track', eventName, data)
  }
}

// Helper for tracking purchases
export function trackPurchase(orderId: string, value: number, currency: string = 'USD') {
  trackEvent('Purchase', {
    transaction_id: orderId,
    value,
    currency,
  })
}

// Helper for tracking add to cart
export function trackAddToCart(productId: string, productName: string, price: number) {
  trackEvent('AddToCart', {
    content_ids: [productId],
    content_name: productName,
    value: price,
    currency: 'USD',
  })
}

// Helper for tracking checkout initiated
export function trackInitiateCheckout(value: number, items: number) {
  trackEvent('InitiateCheckout', {
    value,
    num_items: items,
    currency: 'USD',
  })
}

