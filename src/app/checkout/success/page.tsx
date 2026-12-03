'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { CheckCircle, ArrowLeft, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCart } from '../../../lib/contexts/CartContext';
import { trackPurchase } from '../../../components/tracking-scripts';
import { parseCommerceLines, type CommerceLine } from '../../../lib/tracking/facebook-content';

export default function CheckoutSuccess() {
  const [isLoading, setIsLoading] = useState(true);
  const { clearCart } = useCart();
  const marketingPurchaseFired = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isLoading && typeof window !== 'undefined') {
      const orderId = sessionStorage.getItem('pending_order_id');
      const orderValue = sessionStorage.getItem('pending_order_value');

      if (orderId && orderValue) {
        if (!marketingPurchaseFired.current) {
          marketingPurchaseFired.current = true;
          const value = parseFloat(orderValue);
          if (!Number.isNaN(value)) {
            let lines: CommerceLine[] = [];
            try {
              lines = parseCommerceLines(sessionStorage.getItem('pending_order_items'));
            } catch {
              lines = [];
            }
            trackPurchase(orderId, value, 'USD', lines);
          }
        }
        sessionStorage.removeItem('pending_order_id');
        sessionStorage.removeItem('pending_order_value');
        sessionStorage.removeItem('pending_order_items');
        sessionStorage.removeItem('checkout_initiated');
        sessionStorage.removeItem('checkout_initiated_at');
        sessionStorage.removeItem('checkout_name');
        sessionStorage.removeItem('checkout_email');
        sessionStorage.removeItem('checkout_delivery');
        clearCart();
      }
    }
  }, [isLoading, clearCart]);

  if (isLoading) {
    return (
      <div className="checkout-success-loading">
        <div className="checkout-success-loading-inner">
          <div className="checkout-success-spinner" aria-hidden />
          <p className="checkout-success-loading-text">Processing your payment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-success-page">
      <div className="checkout-success-inner">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="checkout-success-card"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 18 }}
            className="checkout-success-icon-wrap"
          >
            <CheckCircle className="checkout-success-icon" strokeWidth={1.75} aria-hidden />
          </motion.div>

          <h1 className="checkout-success-title">Payment Successful!</h1>

          <p className="checkout-success-text">
            Thank you for your purchase. You will receive a confirmation email shortly with your order
            details.
          </p>

          <div className="checkout-success-actions">
            <Link href="/" className="checkout-success-btn checkout-success-btn-primary">
              <ArrowLeft className="checkout-success-btn-icon" aria-hidden />
              Return Home
            </Link>

            <Link href="/artwork" className="checkout-success-btn checkout-success-btn-secondary">
              <ShoppingBag className="checkout-success-btn-icon" aria-hidden />
              Continue Shopping
            </Link>
          </div>

          <div className="checkout-success-footer">
            <p className="checkout-success-footer-text">
              Questions about your order?{' '}
              <Link href="/contact" className="checkout-success-footer-link">
                Contact us
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
