'use client'

import { useState } from 'react'
import { ShoppingBag, Loader2 } from 'lucide-react'

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  size?: string
  material?: string
}

interface CheckoutOption1Props {
  cartItems: CartItem[]
  total: number
}

export default function CheckoutOption1({ cartItems, total }: CheckoutOption1Props) {
  const [isLoading, setIsLoading] = useState(false)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price)
  }

  const handleCheckout = async () => {
    setIsLoading(true)

    try {
      // Track checkout event
      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.trackCheckout({
          cart_value: total,
          cart_items: cartItems.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            ...(item.size && { size: item.size }),
            ...(item.material && { material: item.material }),
          })),
        })
      }

      // Prepare cart items for Square
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cartItems }),
      })

      if (!response.ok) {
        throw new Error('Failed to create checkout session')
      }

      const { checkoutUrl } = await response.json()
      
      // Store order data in sessionStorage
      sessionStorage.setItem('checkout_initiated', 'true')
      sessionStorage.setItem('checkout_initiated_at', Date.now().toString())
      sessionStorage.setItem('pending_order_value', total.toString())
      sessionStorage.setItem('pending_order_items', JSON.stringify(cartItems))
      
      // Redirect to Square checkout
      window.location.href = checkoutUrl
      
    } catch (error) {
      console.error('Checkout error:', error)
      alert('Unable to proceed to checkout. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="checkout-option-demo">
      <div className="checkout-demo-notice">
        <div className="notice-content">
          <h3>🔀 You will be redirected to Square&apos;s checkout page</h3>
          <p>
            This option redirects you to Square&apos;s hosted checkout page. 
            You&apos;ll complete payment there and return to our site.
          </p>
        </div>
      </div>

      <div className="checkout-demo-container">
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

          <button
            onClick={handleCheckout}
            disabled={isLoading}
            className="checkout-demo-button"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Redirecting to Square...
              </>
            ) : (
              <>
                Proceed to Square Checkout
                <span className="button-arrow">→</span>
              </>
            )}
          </button>

          <div className="checkout-demo-info-box">
            <h4>What happens next:</h4>
            <ol>
              <li>You&apos;ll be redirected to Square&apos;s secure checkout page</li>
              <li>Enter payment details on Square&apos;s domain</li>
              <li>Complete payment (use test card: 4111 1111 1111 1111)</li>
              <li>You&apos;ll be redirected back to our success page</li>
            </ol>
            <p className="info-note">
              ⚠️ Note: We cannot track interactions on Square&apos;s checkout page
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

