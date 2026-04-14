'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'

declare global {
  interface Window {
    KaderBolyAnalytics?: {
      track: (eventName: string, eventData?: Record<string, unknown>) => void
      setConsent: (given: boolean) => void
      hasConsent: () => boolean
      trackPageView: () => void
      trackProductView: (productData?: Record<string, unknown>) => void
      trackAddToCart: (cartData?: Record<string, unknown>) => void
      trackCheckout: (checkoutData?: Record<string, unknown>) => void
      trackPurchase: (orderData?: Record<string, unknown>) => void
      trackFormSubmit: (formData?: Record<string, unknown>) => void
      trackButtonClick: (buttonData?: Record<string, unknown>) => void
      trackScrollDepth?: (depthPercent: number, pathOverride?: string) => void
    }
  }
}

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Check if user has already given consent
    const consent = document.cookie
      .split('; ')
      .find(row => row.startsWith('_kb_consent='))
      ?.split('=')[1]

    // Show banner if no consent decision has been made
    if (!consent) {
      setShowBanner(true)
    }
  }, [])

  const handleAccept = () => {
    if (window.KaderBolyAnalytics) {
      window.KaderBolyAnalytics.setConsent(true)
    }
    setShowBanner(false)
  }

  const handleDecline = () => {
    if (window.KaderBolyAnalytics) {
      window.KaderBolyAnalytics.setConsent(false)
    }
    setShowBanner(false)
  }

  if (!mounted || !showBanner) {
    return null
  }

  return (
    <div className="cookie-consent-banner">
      <div className="cookie-consent-content">
        <div className="cookie-consent-text">
          <h3 className="cookie-consent-title">We Value Your Privacy</h3>
          <p className="cookie-consent-description">
            We use cookies to analyze website traffic and optimize your experience. 
            By accepting, you consent to our use of analytics cookies. 
            <a href="/privacy-policy" className="cookie-consent-link">Learn more</a>
          </p>
        </div>
        <div className="cookie-consent-actions">
          <button
            onClick={handleDecline}
            className="cookie-consent-button cookie-consent-button-decline"
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            className="cookie-consent-button cookie-consent-button-accept"
          >
            Accept
          </button>
        </div>
        <button
          onClick={handleDecline}
          className="cookie-consent-close"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}

