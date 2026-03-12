'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingBag, CreditCard, Loader2, CheckCircle, Mail, ArrowLeft } from 'lucide-react';
import { useCart } from '../../lib/contexts/CartContext';
import { CartItem } from '../../lib/types/cart';

interface SquareCard {
  attach: (element: HTMLElement) => void;
  tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ detail?: string }> }>;
  destroy: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CheckoutPage() {
  const { cart } = useCart();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'payment'>('email');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [cardInput, setCardInput] = useState<SquareCard | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const paymentFormRef = useRef<HTMLDivElement>(null);
  const paymentCompletedRef = useRef(false);
  const cardInputRef = useRef<SquareCard | null>(null);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);

  // Redirect if cart is empty
  useEffect(() => {
    if (cart.items.length === 0 && step === 'email') {
      router.replace('/');
    }
  }, [cart.items.length, router, step]);

  // Load Square Payment Form SDK when step is payment
  useEffect(() => {
    if (step !== 'payment' || typeof window === 'undefined' || !paymentFormRef.current) return;

    const loadSquareSDK = async () => {
      try {
        if (window.Square) {
          initializePaymentForm();
          return;
        }
        const script = document.createElement('script');
        const isProduction = process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production';
        script.src = isProduction
          ? 'https://web.squarecdn.com/v1/square.js'
          : 'https://sandbox.web.squarecdn.com/v1/square.js';
        script.async = true;
        script.onload = initializePaymentForm;
        script.onerror = () => {
          setPaymentError('Failed to load Square payment SDK. Please refresh the page.');
        };
        document.head.appendChild(script);
      } catch (err) {
        console.error('Error loading Square SDK:', err);
        setPaymentError('Failed to load payment form. Please refresh the page.');
      }
    };

    const initializePaymentForm = () => {
      if (!window.Square) {
        setPaymentError('Square SDK failed to load');
        return;
      }
      const applicationId = process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID || '';
      const locationId = process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || '';
      if (!applicationId || !locationId) {
        setPaymentError(
          'Payment form is not configured. Please set NEXT_PUBLIC_SQUARE_APPLICATION_ID and NEXT_PUBLIC_SQUARE_LOCATION_ID.'
        );
        return;
      }
      const payments = window.Square.payments(applicationId, locationId);
      payments
        .card()
        .then((card: SquareCard) => {
          cardInputRef.current = card;
          setCardInput(card);
          if (paymentFormRef.current) card.attach(paymentFormRef.current);
        })
        .catch((err: unknown) => {
          console.error('Error initializing card input:', err);
          setPaymentError('Failed to initialize payment form');
        });
    };

    loadSquareSDK();
    return () => {
      if (cardInputRef.current) {
        cardInputRef.current.destroy();
        cardInputRef.current = null;
      }
    };
  }, [step]);

  // Checkout page abandonment: when user has entered email but not completed payment
  useEffect(() => {
    const checkoutEmail = typeof window !== 'undefined' ? sessionStorage.getItem('checkout_email') : null;
    if (!checkoutEmail || step !== 'payment' || paymentCompletedRef.current) return;

    const handleBeforeUnload = () => {
      if (paymentCompletedRef.current) return;
      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.track('cart_abandonment', {
          cart_value: cart.total,
          cart_items: cart.items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            ...(item.size && { size: item.size }),
            ...(item.material && { material: item.material }),
          })),
          abandoned_at: new Date().toISOString(),
          checkout_email: checkoutEmail,
          abandoned_on_checkout_page: true,
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [step, cart.total, cart.items]);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    sessionStorage.setItem('checkout_email', trimmed);
    sessionStorage.setItem('checkout_initiated', 'true');
    sessionStorage.setItem('checkout_initiated_at', Date.now().toString());

    if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
      window.KaderBolyAnalytics.trackCheckout({
        cart_value: cart.total,
        cart_items: cart.items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          ...(item.size && { size: item.size }),
          ...(item.material && { material: item.material }),
        })),
        checkout_email: trimmed,
      });
    }

    setStep('payment');
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setPaymentError(null);

    try {
      if (!cardInput) {
        throw new Error('Payment form not ready');
      }

      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.track('checkout_form_submit', {
          checkout_type: 'embedded',
          cart_value: cart.total,
          checkout_email: sessionStorage.getItem('checkout_email') || undefined,
        });
      }

      const tokenResult = await cardInput.tokenize();
      if (tokenResult.status !== 'OK') {
        throw new Error(tokenResult.errors?.[0]?.detail || 'Tokenization failed');
      }

      const customerEmail = sessionStorage.getItem('checkout_email') || undefined;
      const cartItems = cart.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        material: item.material,
      }));

      const response = await fetch('/api/checkout/embedded', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: tokenResult.token,
          cartItems,
          totalAmount: Math.round(cart.total * 100),
          customerEmail,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Payment failed');
      }

      paymentCompletedRef.current = true;

      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.trackPurchase({
          order_id: data.orderId,
          order_value: cart.total,
          order_currency: 'USD',
          cart_items: cartItems,
        });
      }

      sessionStorage.setItem('pending_order_id', data.orderId);
      sessionStorage.setItem('pending_order_value', cart.total.toString());
      sessionStorage.setItem('pending_order_items', JSON.stringify(cartItems));

      router.push('/checkout/success');
    } catch (err) {
      console.error('Payment error:', err);
      setPaymentError(err instanceof Error ? err.message : 'Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  if (cart.items.length === 0 && step === 'email') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Your cart is empty.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-900 font-medium hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page-wrapper">
      <div className="checkout-page-content">
        <Link href="/" className="checkout-page-back-link">
          <ArrowLeft className="w-4 h-4" />
          Back to shop
        </Link>

        <h1 className="checkout-page-title">
          {step === 'email' ? 'Checkout' : 'Payment'}
        </h1>

        {step === 'email' ? (
          <div className="checkout-page-card">
            <p className="checkout-page-instruction">
              Enter your email to continue. We use it for order updates and to help recover your
              cart if you leave.
            </p>
            <form onSubmit={handleEmailSubmit} className="checkout-page-form">
              <div>
                <label htmlFor="checkout-email" className="checkout-page-label">
                  Email address
                </label>
                <div className="checkout-page-input-wrap">
                  <Mail className="checkout-page-icon" />
                  <input
                    id="checkout-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError(null);
                    }}
                    placeholder="you@example.com"
                    className="checkout-page-input"
                    autoComplete="email"
                    required
                  />
                </div>
                {emailError && (
                  <p className="checkout-page-error" role="alert">
                    {emailError}
                  </p>
                )}
              </div>
              <button type="submit" className="checkout-page-submit">
                Continue to payment
              </button>
            </form>
          </div>
        ) : (
          <div className="checkout-demo-container checkout-payment-container bg-white rounded-lg shadow-sm border border-gray-200">
            <form onSubmit={handlePaymentSubmit} className="checkout-demo-form">
              <div className="checkout-order-summary">
                <h2 className="checkout-order-summary-title">
                  <ShoppingBag className="w-5 h-5" />
                  Order summary
                </h2>
                <div className="checkout-order-items">
                  {cart.items.map((item: CartItem) => (
                    <div key={item.id} className="checkout-order-item">
                      <div className="checkout-order-item-top">
                        <div className="checkout-order-item-image-wrap">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={80}
                              height={80}
                              className="checkout-order-item-image"
                            />
                          ) : (
                            <div className="checkout-order-item-image-placeholder" />
                          )}
                        </div>
                        <div className="checkout-order-item-price">
                          {formatPrice(item.price * item.quantity)}
                        </div>
                      </div>
                      <h3 className="checkout-order-item-name">{item.name}</h3>
                      <div className="checkout-order-item-details">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.material && <span>Material: {item.material}</span>}
                        <span>Quantity: {item.quantity}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="checkout-order-totals">
                  <div className="checkout-order-row">
                    <span>Subtotal</span>
                    <span>{formatPrice(cart.total)}</span>
                  </div>
                  <div className="checkout-order-row checkout-order-total">
                    <span>Total</span>
                    <span>{formatPrice(cart.total)}</span>
                  </div>
                </div>
              </div>

              <div className="checkout-demo-payment p-6 border-t border-gray-200">
                <h2 className="checkout-demo-section-title flex items-center gap-2 text-lg font-semibold text-gray-900 mb-4">
                  <CreditCard className="w-5 h-5" />
                  Payment
                </h2>
                {paymentError && (
                  <div className="checkout-error-message mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    {paymentError}
                  </div>
                )}
                <div className="payment-form-container mb-4">
                  <div
                    ref={paymentFormRef}
                    id="card-container"
                    className="square-card-container min-h-[42px]"
                  />
                  {!cardInput && (
                    <div className="payment-form-loading flex items-center gap-2 text-gray-500 text-sm py-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading payment form...
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isProcessing || !cardInput}
                  className="checkout-demo-button primary w-full py-3 px-4 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Pay {formatPrice(cart.total)}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    Square?: {
      payments: (applicationId: string, locationId: string) => {
        card: () => Promise<SquareCard>;
      };
    };
  }
}
