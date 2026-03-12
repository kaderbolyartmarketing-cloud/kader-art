'use client'

import { useState } from 'react'
import { ArrowLeft, ExternalLink, CheckCircle, XCircle, Info } from 'lucide-react'
import Link from 'next/link'
import CheckoutOption1 from './checkout-option-1'
import CheckoutOption2 from './checkout-option-2'

export default function CheckoutDemoPage() {
  const [selectedOption, setSelectedOption] = useState<'option1' | 'option2' | null>(null)
  const [cartItems] = useState([
    {
      id: 'demo-1',
      name: 'Valley of Choices - Original Painting',
      price: 2999.99,
      quantity: 1,
      size: '24x36',
      material: 'Oil on Canvas'
    }
  ])

  const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  return (
    <div className="checkout-demo-page">
      <div className="checkout-demo-header">
        <Link href="/admin" className="checkout-demo-back">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <div className="checkout-demo-title-section">
          <h1 className="checkout-demo-title">Checkout Options Comparison</h1>
          <p className="checkout-demo-subtitle">
            Compare both checkout implementations side-by-side
          </p>
        </div>
      </div>

      {!selectedOption ? (
        <div className="checkout-demo-selection">
          <div className="checkout-options-grid">
            {/* Option 1: Square Quick Pay (Redirect) */}
            <div className="checkout-option-card">
              <div className="checkout-option-header">
                <div className="checkout-option-badge new">Alternative</div>
                <h2 className="checkout-option-title">Option 1: Square Quick Pay</h2>
                <p className="checkout-option-subtitle">Redirect to Square&apos;s Hosted Checkout</p>
              </div>

              <div className="checkout-option-features">
                <div className="feature-list">
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Fast to implement</span>
                  </div>
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Square handles PCI compliance</span>
                  </div>
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Built-in security & fraud protection</span>
                  </div>
                  <div className="feature-item negative">
                    <XCircle className="w-4 h-4" />
                    <span>Limited UI customization</span>
                  </div>
                  <div className="feature-item negative">
                    <XCircle className="w-4 h-4" />
                    <span>No GTM tracking on checkout page</span>
                  </div>
                  <div className="feature-item negative">
                    <XCircle className="w-4 h-4" />
                    <span>Redirects away from your site</span>
                  </div>
                </div>
              </div>

              <div className="checkout-option-details">
                <div className="detail-section">
                  <h3 className="detail-title">How it works:</h3>
                  <ol className="detail-list">
                    <li>User clicks &quot;Checkout&quot; on your site</li>
                    <li>Redirected to Square&apos;s checkout page</li>
                    <li>Completes payment on Square&apos;s domain</li>
                    <li>Redirected back to your success page</li>
                  </ol>
                </div>

                <div className="detail-section">
                  <h3 className="detail-title">Tracking:</h3>
                  <ul className="detail-list">
                    <li>✅ Track checkout initiation</li>
                    <li>❌ Cannot track checkout page interactions</li>
                    <li>✅ Track purchase on success page</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setSelectedOption('option1')}
                className="checkout-option-button"
              >
                Try Option 1
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>

            {/* Option 2: Embedded Payment Form */}
            <div className="checkout-option-card">
              <div className="checkout-option-header">
                <div className="checkout-option-badge current">Current</div>
                <h2 className="checkout-option-title">Option 2: Embedded Payment Form</h2>
                <p className="checkout-option-subtitle">Custom Hosted Checkout with Square SDK</p>
              </div>

              <div className="checkout-option-features">
                <div className="feature-list">
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Full UI/UX control</span>
                  </div>
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Complete GTM tracking</span>
                  </div>
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Stays on your domain</span>
                  </div>
                  <div className="feature-item positive">
                    <CheckCircle className="w-4 h-4" />
                    <span>Custom branding & styling</span>
                  </div>
                  <div className="feature-item negative">
                    <XCircle className="w-4 h-4" />
                    <span>More development time</span>
                  </div>
                  <div className="feature-item negative">
                    <XCircle className="w-4 h-4" />
                    <span>More complex implementation</span>
                  </div>
                </div>
              </div>

              <div className="checkout-option-details">
                <div className="detail-section">
                  <h3 className="detail-title">How it works:</h3>
                  <ol className="detail-list">
                    <li>User clicks &quot;Checkout&quot; on your site</li>
                    <li>Stays on your domain</li>
                    <li>Square Payment Form embedded in your page</li>
                    <li>Payment processed via Square SDK</li>
                    <li>Shows your custom success page</li>
                  </ol>
                </div>

                <div className="detail-section">
                  <h3 className="detail-title">Tracking:</h3>
                  <ul className="detail-list">
                    <li>✅ Track all checkout interactions</li>
                    <li>✅ Full GTM tracking support</li>
                    <li>✅ Track form field interactions</li>
                    <li>✅ Track time on checkout page</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setSelectedOption('option2')}
                className="checkout-option-button primary"
              >
                Try Option 2
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="checkout-demo-info">
            <div className="info-card">
              <Info className="w-5 h-5" />
              <div>
                <h3>Test Both Options</h3>
                <p>
                  Click &quot;Try Option&quot; to experience each checkout flow. Use Square&apos;s test card: 
                  <code>4111 1111 1111 1111</code> (any future expiry, any CVV)
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="checkout-demo-test">
          <div className="demo-test-header">
            <button
              onClick={() => setSelectedOption(null)}
              className="demo-back-button"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Comparison
            </button>
            <h2 className="demo-test-title">
              {selectedOption === 'option1' ? 'Option 1: Square Quick Pay' : 'Option 2: Embedded Payment Form'}
            </h2>
          </div>

          <div className="demo-test-content">
            {selectedOption === 'option1' ? (
              <CheckoutOption1 cartItems={cartItems} total={total} />
            ) : (
              <CheckoutOption2 cartItems={cartItems} total={total} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

