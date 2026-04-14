'use client'

import { useState, useEffect, useRef } from 'react'
import { ShoppingBag, CreditCard, Loader2, CheckCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  sanitizeSquareClientString,
  squareApplicationIdEnvHint,
} from '../../../../lib/square/web-payments-env'

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  size?: string
  material?: string
}

interface CheckoutOption2Props {
  cartItems: CartItem[]
  total: number
}

interface SquareCard {
  attach: (element: HTMLElement) => void
  tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ detail?: string }> }>
  destroy: () => void
}

export default function CheckoutOption2({ cartItems, total }: CheckoutOption2Props) {
  const [cardInput, setCardInput] = useState<SquareCard | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const paymentFormRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price)
  }

  useEffect(() => {
    // Load Square Payment Form SDK
    const loadSquareSDK = async () => {
      if (typeof window === 'undefined' || !paymentFormRef.current) return

      try {
        // Check if Square SDK is already loaded
        if (window.Square) {
          initializePaymentForm()
          return
        }

        // Load Square Web Payments SDK from CDN
        const script = document.createElement('script')
        const isProduction = process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production'
        script.src = isProduction
          ? 'https://web.squarecdn.com/v1/square.js'
          : 'https://sandbox.web.squarecdn.com/v1/square.js'
        script.async = true
        script.onload = initializePaymentForm
        script.onerror = () => {
          setError('Failed to load Square payment SDK. Please refresh the page.')
        }
        document.head.appendChild(script)
      } catch (err) {
        console.error('Error loading Square SDK:', err)
        setError('Failed to load payment form. Please refresh the page.')
      }
    }

    const initializePaymentForm = () => {
      if (!window.Square) {
        setError('Square SDK failed to load')
        return
      }

      try {
        // For Square Web Payments SDK, we need applicationId and locationId
        // Note: Application ID is different from Access Token
        // You can find it in Square Developer Dashboard -> Application -> Credentials
        const isProduction = process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production'
        const applicationId = sanitizeSquareClientString(
          process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID
        )
        const locationId = sanitizeSquareClientString(process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID)

        if (!applicationId || !locationId) {
          setError('Square configuration missing. Please set NEXT_PUBLIC_SQUARE_APPLICATION_ID and NEXT_PUBLIC_SQUARE_LOCATION_ID in your environment variables.')
          return
        }

        const hint = squareApplicationIdEnvHint(applicationId, isProduction)
        if (hint) {
          setError(hint)
          return
        }

        const payments = window.Square.payments(applicationId, locationId)
        
        payments.card().then((card: SquareCard) => {
          setCardInput(card)
          card.attach(paymentFormRef.current!)
        }).catch((err: unknown) => {
          console.error('Error initializing card input:', err)
          setError('Failed to initialize payment form')
        })
      } catch (err) {
        console.error('Error setting up Square:', err)
        setError('Failed to set up payment form')
      }
    }

    loadSquareSDK()

    return () => {
      // Cleanup
      if (cardInput) {
        cardInput.destroy()
      }
    }
  }, [cardInput])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsProcessing(true)
    setError(null)

    try {
      if (!cardInput) {
        throw new Error('Payment form not ready')
      }

      // Track checkout form submission
      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.track('checkout_form_submit', {
          checkout_type: 'embedded',
          cart_value: total,
        })
      }

      // Tokenize the card
      const tokenResult = await cardInput.tokenize()
      
      if (tokenResult.status === 'OK') {
        // Send payment to backend
        const response = await fetch('/api/checkout/embedded', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sourceId: tokenResult.token,
            cartItems,
            totalAmount: Math.round(total * 100), // Convert to cents
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Payment failed')
        }

        // Track successful payment
        if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
          window.KaderBolyAnalytics.trackPurchase({
            order_id: data.orderId,
            order_value: total,
            order_currency: 'USD',
            cart_items: cartItems,
          })
        }

        // Store order data
        sessionStorage.setItem('pending_order_id', data.orderId)
        sessionStorage.setItem('pending_order_value', total.toString())
        sessionStorage.setItem('pending_order_items', JSON.stringify(cartItems))

        // Redirect to success page
        router.push('/checkout/success')
      } else {
        throw new Error(tokenResult.errors?.[0]?.detail || 'Tokenization failed')
      }
    } catch (err) {
      console.error('Payment error:', err)
      setError(err instanceof Error ? err.message : 'Payment failed. Please try again.')
      setIsProcessing(false)
    }
  }

  return (
    <div className="checkout-option-demo">
      <div className="checkout-demo-notice success">
        <div className="notice-content">
          <h3>✅ You stay on our website</h3>
          <p>
            This option keeps you on our domain throughout the checkout process.
            Full GTM tracking and custom styling available.
          </p>
        </div>
      </div>

      <div className="checkout-demo-container">
        <form onSubmit={handleSubmit} className="checkout-demo-form">
          <div className="checkout-demo-cart">
            <h2 className="checkout-demo-section-title">
              <ShoppingBag className="w-5 h-5" />
              Order Summary
            </h2>

            <div className="checkout-demo-items">
              {cartItems.map((item) => (
                <div key={item.id} className="checkout-demo-item">
                  <div className="item-info">
                    <h3 className="item-name">{item.name}</h3>
                    {item.size && (
                      <p className="item-details">Size: {item.size}</p>
                    )}
                    {item.material && (
                      <p className="item-details">Material: {item.material}</p>
                    )}
                    <p className="item-quantity">Quantity: {item.quantity}</p>
                  </div>
                  <div className="item-price">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="checkout-demo-total">
              <div className="total-row">
                <span>Subtotal</span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="total-row">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="total-row final">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
          </div>

          <div className="checkout-demo-payment">
            <h2 className="checkout-demo-section-title">
              <CreditCard className="w-5 h-5" />
              Payment Information
            </h2>

            {error && (
              <div className="checkout-error-message">
                {error}
              </div>
            )}

            <div className="payment-form-container">
              <div 
                ref={paymentFormRef}
                id="card-container"
                className="square-card-container"
              />
              {!cardInput && (
                <div className="payment-form-loading">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading payment form...
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isProcessing || !cardInput}
              className="checkout-demo-button primary"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing Payment...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Complete Payment
                </>
              )}
            </button>

            <div className="checkout-demo-info-box">
              <h4>What happens next:</h4>
              <ol>
                <li>Enter payment details in the form above</li>
                <li>Payment is securely processed by Square</li>
                <li>You stay on our website throughout</li>
                <li>See our custom success page</li>
              </ol>
              <p className="info-note success">
                ✅ Full tracking available - all interactions are tracked
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
