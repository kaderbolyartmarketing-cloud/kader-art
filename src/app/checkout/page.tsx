'use client';

import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Loader2, CheckCircle, Mail, ArrowLeft } from 'lucide-react';
import { useCart } from '../../lib/contexts/CartContext';
import { CartItem } from '../../lib/types/cart';
import { unifiedTrackCheckout } from '../../lib/tracking/unified-commerce-tracking';
import {
  sanitizeSquareClientString,
  squareApplicationIdEnvHint,
} from '../../lib/square/web-payments-env';
import { COUNTRY_OPTIONS } from '../../lib/checkout/country-options';
import { getShippingCentsForCountry, normalizeCountryCode } from '../../lib/checkout/shipping';

interface SquareCard {
  attach: (element: HTMLElement | string) => void | Promise<void>;
  tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ detail?: string }> }>;
  destroy: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const US_ZIP_REGEX = /^\d{5}(-\d{4})?$/;

export default function CheckoutPage() {
  const { cart } = useCart();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'delivery' | 'payment'>('email');
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [delivery, setDelivery] = useState({
    firstName: '',
    lastName: '',
    address: '',
    addressLine2: '',
    city: '',
    state: '',
    zip: '',
    phone: '',
    countryCode: 'US',
  });
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [cardInput, setCardInput] = useState<SquareCard | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const paymentFormRef = useRef<HTMLDivElement>(null);
  const paymentCompletedRef = useRef(false);
  const cardInputRef = useRef<SquareCard | null>(null);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);

  const shippingCents = useMemo(
    () => getShippingCentsForCountry(delivery.countryCode),
    [delivery.countryCode]
  );
  const orderTotal = cart.total + shippingCents / 100;
  const isUS = normalizeCountryCode(delivery.countryCode) === 'US';

  // Redirect if cart is empty
  useEffect(() => {
    if (cart.items.length === 0 && step === 'email') {
      router.replace('/');
    }
  }, [cart.items.length, router, step]);

  // Load Square Web Payments SDK when payment step is active.
  // useLayoutEffect + no ref guard: useEffect often ran before #card-container mounted, so the
  // effect bailed out and never appended the script (refs do not retrigger effects).
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;

    if (step !== 'payment') {
      if (cardInputRef.current) {
        try {
          cardInputRef.current.destroy();
        } catch {
          /* ignore */
        }
        cardInputRef.current = null;
      }
      setCardInput(null);
      return;
    }

    let cancelled = false;
    const SCRIPT_ATTR = 'data-kb-square-web-payments';

    const squareScriptSrc =
      process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production'
        ? 'https://web.squarecdn.com/v1/square.js'
        : 'https://sandbox.web.squarecdn.com/v1/square.js';

    const loadSquareScript = (): Promise<void> =>
      new Promise((resolve, reject) => {
        if (window.Square) {
          resolve();
          return;
        }
        const existing = document.querySelector<HTMLScriptElement>(`script[${SCRIPT_ATTR}]`);
        if (existing) {
          if (window.Square) {
            resolve();
            return;
          }
          existing.addEventListener(
            'load',
            () => {
              if (window.Square) resolve();
              else reject(new Error('Square SDK not available after script load'));
            },
            { once: true }
          );
          existing.addEventListener('error', () => reject(new Error('Square script failed')), { once: true });
          queueMicrotask(() => {
            if (window.Square) resolve();
          });
          return;
        }
        const script = document.createElement('script');
        script.setAttribute(SCRIPT_ATTR, 'true');
        script.src = squareScriptSrc;
        script.async = true;
        script.onload = () => {
          if (window.Square) resolve();
          else reject(new Error('Square global missing after load'));
        };
        script.onerror = () => reject(new Error('Failed to load Square payment SDK'));
        document.head.appendChild(script);
      });

    const waitForCardContainer = (cb: () => void, attempt = 0) => {
      if (cancelled) return;
      if (paymentFormRef.current) {
        cb();
        return;
      }
      if (attempt > 200) {
        setPaymentError('Payment form container did not load. Please refresh the page.');
        return;
      }
      requestAnimationFrame(() => waitForCardContainer(cb, attempt + 1));
    };

    const run = async () => {
      setPaymentError(null);
      try {
        await loadSquareScript();
        if (cancelled) return;

        if (!window.Square) {
          setPaymentError('Square SDK failed to load. Check your network or ad blockers.');
          return;
        }

        const isProduction = process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production';
        const applicationId = sanitizeSquareClientString(
          process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID
        );
        const locationId = sanitizeSquareClientString(process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID);
        if (!applicationId || !locationId) {
          setPaymentError(
            'Payment form is not configured. Set NEXT_PUBLIC_SQUARE_APPLICATION_ID and NEXT_PUBLIC_SQUARE_LOCATION_ID.'
          );
          return;
        }

        const envHint = squareApplicationIdEnvHint(applicationId, isProduction);
        if (envHint) {
          setPaymentError(envHint);
          return;
        }

        let payments: ReturnType<NonNullable<typeof window.Square>['payments']>;
        try {
          payments = window.Square.payments(applicationId, locationId);
        } catch (e: unknown) {
          const errName =
            e && typeof e === 'object' && 'name' in e ? String((e as { name: string }).name) : '';
          if (errName === 'InvalidApplicationIdError') {
            setPaymentError(
              'Invalid Square Application ID. Use the Application ID from Square Developer Dashboard → Applications (Sandbox ID with sandbox mode, production ID with production). Do not use the Access Token or Location ID. Remove quotes around values in .env.local and restart `next dev`.'
            );
            return;
          }
          throw e;
        }

        const card = await payments.card();
        if (cancelled) {
          card.destroy();
          return;
        }

        cardInputRef.current = card;
        setCardInput(card);

        waitForCardContainer(async () => {
          if (cancelled || !paymentFormRef.current) return;
          try {
            await Promise.resolve(card.attach(paymentFormRef.current));
          } catch (err) {
            console.error('Square card.attach error:', err);
            setPaymentError('Could not display the card form. Please refresh and try again.');
          }
        });
      } catch (err) {
        console.error('Square SDK error:', err);
        if (cancelled) return;
        const errName =
          err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
        if (errName === 'InvalidApplicationIdError') {
          setPaymentError(
            'Invalid Square Application ID. Match Sandbox vs Production: sandbox script needs the Sandbox Application ID (often starts with sandbox-sq0idb-). Production needs sq0idp-… Set NEXT_PUBLIC_SQUARE_ENVIRONMENT accordingly. Restart Next.js after changing .env.'
          );
          return;
        }
        setPaymentError('Failed to load payment form. Please refresh the page.');
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (cardInputRef.current) {
        try {
          cardInputRef.current.destroy();
        } catch {
          /* ignore */
        }
        cardInputRef.current = null;
      }
      setCardInput(null);
    };
  }, [step]);

  // Checkout page abandonment: when user has entered email but not completed payment
  useEffect(() => {
    const checkoutEmail = typeof window !== 'undefined' ? sessionStorage.getItem('checkout_email') : null;
    if (!checkoutEmail || (step !== 'delivery' && step !== 'payment') || paymentCompletedRef.current) return;

    const handleBeforeUnload = () => {
      if (paymentCompletedRef.current) return;
      const checkoutName = sessionStorage.getItem('checkout_name') || undefined;
      const checkoutDeliveryRaw = sessionStorage.getItem('checkout_delivery');
      let checkoutDelivery: Record<string, unknown> | undefined;
      let orderValueWithShipping = cart.total;
      if (checkoutDeliveryRaw) {
        try {
          checkoutDelivery = JSON.parse(checkoutDeliveryRaw) as Record<string, unknown>;
          const cc =
            typeof checkoutDelivery.countryCode === 'string' ? checkoutDelivery.countryCode : 'US';
          orderValueWithShipping = cart.total + getShippingCentsForCountry(cc) / 100;
        } catch {
          checkoutDelivery = undefined;
        }
      }
      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.track('cart_abandonment', {
          cart_value: orderValueWithShipping,
          cart_items: cart.items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            ...(item.size && { size: item.size }),
            ...(item.material && { material: item.material }),
            ...(item.isPrint != null && { isPrint: item.isPrint }),
            ...(item.variantId && { variantId: item.variantId }),
            ...(item.productId && { productId: item.productId }),
            ...(item.variantSku && { variantSku: item.variantSku }),
          ...(item.contentId && { contentId: item.contentId }),
            ...(item.frameType && { frameType: item.frameType }),
            ...(item.printMaterial && { printMaterial: item.printMaterial }),
            ...(item.sizeLabel && { sizeLabel: item.sizeLabel }),
            ...(item.printEdition && { printEdition: item.printEdition }),
            ...(item.printPanelId && { printPanelId: item.printPanelId }),
            ...(item.printPanelLabel && { printPanelLabel: item.printPanelLabel }),
            ...(item.originalEdition && { originalEdition: item.originalEdition }),
            ...(item.originalPanelId && { originalPanelId: item.originalPanelId }),
            ...(item.originalPanelLabel && { originalPanelLabel: item.originalPanelLabel }),
            ...(item.printSide && { printSide: item.printSide }),
            ...(item.assetUrl && { assetUrl: item.assetUrl }),
          })),
          abandoned_at: new Date().toISOString(),
          checkout_name: checkoutName,
          checkout_email: checkoutEmail,
          checkout_delivery: checkoutDelivery,
          abandoned_on_checkout_page: true,
          checkout_step: step,
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [step, cart.total, cart.items]);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setEmailError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('Please enter your name.');
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    sessionStorage.setItem('checkout_name', trimmedName);
    sessionStorage.setItem('checkout_email', trimmed);
    sessionStorage.setItem('checkout_initiated', 'true');
    sessionStorage.setItem('checkout_initiated_at', Date.now().toString());

    unifiedTrackCheckout(
      {
        cart_value: cart.total,
        cart_items: cart.items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          ...(item.size && { size: item.size }),
          ...(item.material && { material: item.material }),
          ...(item.isPrint != null && { isPrint: item.isPrint }),
          ...(item.variantId && { variantId: item.variantId }),
          ...(item.productId && { productId: item.productId }),
          ...(item.variantSku && { variantSku: item.variantSku }),
          ...(item.contentId && { contentId: item.contentId }),
          ...(item.frameType && { frameType: item.frameType }),
          ...(item.printMaterial && { printMaterial: item.printMaterial }),
          ...(item.sizeLabel && { sizeLabel: item.sizeLabel }),
          ...(item.printEdition && { printEdition: item.printEdition }),
          ...(item.printPanelId && { printPanelId: item.printPanelId }),
          ...(item.printPanelLabel && { printPanelLabel: item.printPanelLabel }),
          ...(item.originalEdition && { originalEdition: item.originalEdition }),
          ...(item.originalPanelId && { originalPanelId: item.originalPanelId }),
          ...(item.originalPanelLabel && { originalPanelLabel: item.originalPanelLabel }),
          ...(item.printSide && { printSide: item.printSide }),
          ...(item.assetUrl && { assetUrl: item.assetUrl }),
        })),
        checkout_name: trimmedName,
        checkout_email: trimmed,
      },
      cart.itemCount
    );

    setStep('delivery');
  };

  const handleDeliveryChange = (field: keyof typeof delivery, value: string) => {
    setDelivery((prev) => ({ ...prev, [field]: value }));
    setDeliveryError(null);
  };

  const handleDeliveryContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setDeliveryError(null);

    const requiredFields: (keyof typeof delivery)[] = [
      'firstName',
      'lastName',
      'address',
      'city',
      'state',
      'zip',
      'phone',
      'countryCode',
    ];
    const missing = requiredFields.filter((key) => !String(delivery[key]).trim());
    if (missing.length > 0) {
      setDeliveryError('Please complete all delivery fields.');
      return;
    }

    const zipTrim = delivery.zip.trim();
    if (isUS) {
      if (!US_ZIP_REGEX.test(zipTrim)) {
        setDeliveryError('Please enter a valid US ZIP code (e.g. 12345 or 12345-6789).');
        return;
      }
    } else if (zipTrim.length < 2 || zipTrim.length > 20) {
      setDeliveryError('Please enter a valid postal code.');
      return;
    }

    sessionStorage.setItem('checkout_delivery', JSON.stringify(delivery));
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
          cart_value: orderTotal,
          checkout_email: sessionStorage.getItem('checkout_email') || undefined,
          checkout_name: sessionStorage.getItem('checkout_name') || undefined,
            checkout_delivery_present: !!sessionStorage.getItem('checkout_delivery'),
        });
      }

      const tokenResult = await cardInput.tokenize();
      if (tokenResult.status !== 'OK') {
        throw new Error(tokenResult.errors?.[0]?.detail || 'Tokenization failed');
      }

      const customerEmail = sessionStorage.getItem('checkout_email') || undefined;
      const customerName = sessionStorage.getItem('checkout_name') || undefined;
      const customerDeliveryRaw = sessionStorage.getItem('checkout_delivery');
      let customerDelivery: Record<string, unknown> | undefined;
      if (customerDeliveryRaw) {
        try {
          customerDelivery = JSON.parse(customerDeliveryRaw) as Record<string, unknown>;
        } catch {
          customerDelivery = undefined;
        }
      }
      const cartItems = cart.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        material: item.material,
        ...(item.isPrint != null && { isPrint: item.isPrint }),
        ...(item.variantId && { variantId: item.variantId }),
        ...(item.productId && { productId: item.productId }),
        ...(item.variantSku && { variantSku: item.variantSku }),
        ...(item.frameType && { frameType: item.frameType }),
        ...(item.printMaterial && { printMaterial: item.printMaterial }),
        ...(item.sizeLabel && { sizeLabel: item.sizeLabel }),
        ...(item.printEdition && { printEdition: item.printEdition }),
        ...(item.printPanelId && { printPanelId: item.printPanelId }),
        ...(item.printPanelLabel && { printPanelLabel: item.printPanelLabel }),
        ...(item.originalEdition && { originalEdition: item.originalEdition }),
        ...(item.originalPanelId && { originalPanelId: item.originalPanelId }),
        ...(item.originalPanelLabel && { originalPanelLabel: item.originalPanelLabel }),
        ...(item.printSide && { printSide: item.printSide }),
        ...(item.assetUrl && { assetUrl: item.assetUrl }),
        ...(item.image && { image: item.image }),
      }));

      const response = await fetch('/api/checkout/embedded', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: tokenResult.token,
          cartItems,
          totalAmount: Math.round(orderTotal * 100),
          customerEmail,
          customerName,
          deliveryDetails: customerDelivery,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
          // Reason code only (e.g. CVV_FAILURE) — never card data. Powers the checkout funnel.
          window.KaderBolyAnalytics.track('payment_failed', {
            checkout_type: 'embedded',
            cart_value: orderTotal,
            error_code: typeof data.code === 'string' ? data.code : `HTTP_${response.status}`,
          });
        }
        throw new Error(data.error || 'Payment failed');
      }

      paymentCompletedRef.current = true;

      sessionStorage.setItem('pending_order_id', data.orderId);
      sessionStorage.setItem('pending_order_value', orderTotal.toString());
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
      <div className="checkout-empty">
        <div className="checkout-empty-inner">
          <p className="checkout-empty-text">Your cart is empty.</p>
          <Link href="/" className="checkout-empty-link">
            <ArrowLeft className="checkout-empty-icon" />
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-page-inner">
        <Link href="/" className="checkout-page-back-link">
          <ArrowLeft className="checkout-back-icon" />
          Back to shop
        </Link>

        <div className="checkout-layout">
          {/* Left: Steps */}
          <div className="checkout-steps-column">
            {/* Your Email */}
            <div className="checkout-step-card">
              <div className="checkout-step-header">
                <h2 className="checkout-step-title">Your Email</h2>
                {step === 'payment' && (
                  <button
                    type="button"
                    onClick={() => setStep('email')}
                    className="checkout-step-edit"
                  >
                    Edit
                  </button>
                )}
              </div>
              <div className="checkout-step-body">
                {step === 'email' ? (
                  <form onSubmit={handleEmailSubmit} className="checkout-email-form">
                    <div className="checkout-email-fields">
                      <div>
                        <label htmlFor="checkout-name" className="checkout-page-label">
                          Name
                        </label>
                        <div className="checkout-page-input-wrap">
                          <input
                            id="checkout-name"
                            type="text"
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              setNameError(null);
                            }}
                            placeholder="Full name"
                            className="checkout-page-input checkout-name-input"
                            autoComplete="name"
                            required
                          />
                        </div>
                        {nameError && (
                          <p className="checkout-page-error" role="alert">
                            {nameError}
                          </p>
                        )}
                      </div>
                      <label htmlFor="checkout-email" className="checkout-page-label">
                        Email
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
                          placeholder="Email address"
                          className="checkout-page-input"
                          autoComplete="email"
                          required
                        />
                      </div>
                      <p className="checkout-page-helper">
                        You&apos;ll receive receipts and notifications at this email.
                      </p>
                      {emailError && (
                        <p className="checkout-page-error" role="alert">
                          {emailError}
                        </p>
                      )}
                    </div>
                    <button type="submit" className="checkout-page-submit">
                      Continue
                    </button>
                  </form>
                ) : (
                  <div className="checkout-email-summary">
                    <span>{name} &middot; {email}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery */}
            <div className="checkout-step-card">
              <div className="checkout-step-header">
                <h2 className="checkout-step-title">Delivery</h2>
                <span className="checkout-step-caption">{step === 'payment' ? 'Included' : ''}</span>
              </div>
              {step !== 'email' && (
                <div className="checkout-step-body">
                  <form onSubmit={handleDeliveryContinue} className="checkout-delivery-form">
                  <div className="checkout-delivery-grid">
                    <div>
                      <label htmlFor="delivery-first-name" className="checkout-page-label">
                        First Name
                      </label>
                      <div className="checkout-page-input-wrap">
                        <input
                          id="delivery-first-name"
                          type="text"
                          value={delivery.firstName}
                          onChange={(e) => handleDeliveryChange('firstName', e.target.value)}
                          className="checkout-page-input checkout-name-input"
                          autoComplete="given-name"
                          placeholder="First name"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="delivery-last-name" className="checkout-page-label">
                        Last Name
                      </label>
                      <div className="checkout-page-input-wrap">
                        <input
                          id="delivery-last-name"
                          type="text"
                          value={delivery.lastName}
                          onChange={(e) => handleDeliveryChange('lastName', e.target.value)}
                          className="checkout-page-input checkout-name-input"
                          autoComplete="family-name"
                          placeholder="Last name"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="delivery-country" className="checkout-page-label">
                      Country / Region
                    </label>
                    <div className="checkout-page-input-wrap">
                      <select
                        id="delivery-country"
                        value={delivery.countryCode}
                        onChange={(e) => handleDeliveryChange('countryCode', e.target.value)}
                        className="checkout-page-input checkout-name-input"
                        autoComplete="country"
                        required
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="delivery-address" className="checkout-page-label">
                      Address
                    </label>
                    <div className="checkout-page-input-wrap">
                      <input
                        id="delivery-address"
                        type="text"
                        value={delivery.address}
                        onChange={(e) => handleDeliveryChange('address', e.target.value)}
                        className="checkout-page-input checkout-name-input"
                        autoComplete="street-address"
                        placeholder="Street address"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="delivery-address-line2" className="checkout-page-label">
                      Address line 2 (optional)
                    </label>
                    <div className="checkout-page-input-wrap">
                      <input
                        id="delivery-address-line2"
                        type="text"
                        value={delivery.addressLine2}
                        onChange={(e) => handleDeliveryChange('addressLine2', e.target.value)}
                        className="checkout-page-input checkout-name-input"
                        autoComplete="address-line2"
                        placeholder="Apartment, suite, unit, building, floor, etc."
                      />
                    </div>
                  </div>

                  <div className="checkout-delivery-grid">
                    <div>
                      <label htmlFor="delivery-city" className="checkout-page-label">
                        City
                      </label>
                      <div className="checkout-page-input-wrap">
                        <input
                          id="delivery-city"
                          type="text"
                          value={delivery.city}
                          onChange={(e) => handleDeliveryChange('city', e.target.value)}
                          className="checkout-page-input checkout-name-input"
                          autoComplete="address-level2"
                          placeholder="City"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="delivery-state" className="checkout-page-label">
                        {isUS ? 'State' : 'State / Province / Region'}
                      </label>
                      <div className="checkout-page-input-wrap">
                        <input
                          id="delivery-state"
                          type="text"
                          value={delivery.state}
                          onChange={(e) => handleDeliveryChange('state', e.target.value)}
                          className="checkout-page-input checkout-name-input"
                          autoComplete="address-level1"
                          placeholder={isUS ? 'State' : 'Region'}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="delivery-zip" className="checkout-page-label">
                        {isUS ? 'ZIP code' : 'Postal code'}
                      </label>
                      <div className="checkout-page-input-wrap">
                        <input
                          id="delivery-zip"
                          type="text"
                          value={delivery.zip}
                          onChange={(e) => handleDeliveryChange('zip', e.target.value)}
                          className="checkout-page-input checkout-name-input"
                          autoComplete="postal-code"
                          placeholder={isUS ? '12345' : 'Postal code'}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="delivery-phone" className="checkout-page-label">
                      Phone Number
                    </label>
                    <div className="checkout-page-input-wrap">
                      <input
                        id="delivery-phone"
                        type="tel"
                        value={delivery.phone}
                        onChange={(e) => handleDeliveryChange('phone', e.target.value)}
                        className="checkout-page-input checkout-name-input"
                        autoComplete="tel"
                        placeholder="Phone number"
                        required
                      />
                    </div>
                  </div>

                    {deliveryError && (
                      <p className="checkout-page-error" role="alert">
                        {deliveryError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="checkout-page-submit"
                    >
                      Continue
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Payment */}
            <div className="checkout-step-card">
              <div className="checkout-step-header">
                <h2 className="checkout-step-title">Payment</h2>
              </div>
              {step === 'payment' && (
                <form onSubmit={handlePaymentSubmit} className="checkout-payment-form">
                  {paymentError && (
                    <div className="checkout-error-message">
                      {paymentError}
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
                        <Loader2 className="payment-loading-icon" />
                        Loading payment form...
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={isProcessing || !cardInput}
                    className="checkout-payment-button"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="payment-loading-icon" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="payment-check-icon" />
                        Pay {formatPrice(orderTotal)}
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Review & Purchase (static placeholder) */}
            <div className="checkout-step-card">
              <div className="checkout-step-header">
                <h2 className="checkout-step-title">Review &amp; Purchase</h2>
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="checkout-summary-card">
            <div className="checkout-summary-header">
              <h2 className="checkout-summary-title">
                <ShoppingBag className="checkout-summary-icon" />
                Order Summary
              </h2>
            </div>
            <div className="checkout-summary-body">
              <div className="checkout-summary-items">
                {cart.items.map((item: CartItem) => (
                  <div key={item.id} className="checkout-summary-item">
                    <div className="checkout-summary-image-wrap">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={64}
                          height={64}
                          className="checkout-summary-image"
                        />
                      ) : (
                        <div className="checkout-summary-image-placeholder" />
                      )}
                    </div>
                    <div className="checkout-summary-item-main">
                      <div className="checkout-summary-item-row">
                        <span>{item.name}</span>
                        <span>{formatPrice(item.price * item.quantity)}</span>
                      </div>
                      <div className="checkout-summary-item-meta">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.material && <span>Material: {item.material}</span>}
                        <span>Qty: {item.quantity}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Gift / Discount Code placeholder */}
              <div className="checkout-summary-discount">
                <label className="checkout-summary-discount-label">
                  Gift or Discount Code
                </label>
                <div className="checkout-summary-discount-row">
                  <input
                    type="text"
                    className="checkout-summary-discount-input"
                    placeholder="Gift or Discount Code"
                    disabled
                  />
                  <button
                    type="button"
                    className="checkout-summary-discount-button"
                    disabled
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Totals */}
              <div className="checkout-summary-totals">
                <div className="checkout-summary-row">
                  <span>Subtotal</span>
                  <span>{formatPrice(cart.total)}</span>
                </div>
                <div className="checkout-summary-row">
                  <span>Tax</span>
                  <span>$0.00</span>
                </div>
                <div className="checkout-summary-row">
                  <span>Shipping</span>
                  <span>{formatPrice(shippingCents / 100)}</span>
                </div>
                <div className="checkout-summary-row checkout-summary-row-total">
                  <span>Total</span>
                  <span>{formatPrice(orderTotal)}</span>
                </div>
              </div>

              <div className="checkout-summary-security">
                <span className="checkout-summary-security-icon-wrap">
                  <CheckCircle className="checkout-summary-security-icon" />
                </span>
                <span>Secure SSL checkout</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
