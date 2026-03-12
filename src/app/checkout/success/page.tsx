'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, ArrowLeft, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCart } from '../../../lib/contexts/CartContext';

export default function CheckoutSuccess() {
  const [isLoading, setIsLoading] = useState(true);
  const { clearCart } = useCart();

  useEffect(() => {
    // Simulate loading while Square processes the payment
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Track purchase event after payment success
    if (!isLoading && typeof window !== 'undefined' && window.KaderBolyAnalytics) {
      const orderId = sessionStorage.getItem('pending_order_id');
      const orderValue = sessionStorage.getItem('pending_order_value');
      const orderItems = sessionStorage.getItem('pending_order_items');

      if (orderId && orderValue) {
        try {
          const items = orderItems ? JSON.parse(orderItems) : [];
          
          window.KaderBolyAnalytics.trackPurchase({
            order_id: orderId,
            order_value: parseFloat(orderValue),
            order_currency: 'USD',
            cart_items: items,
          });

          // Clear session storage and cart after tracking
          sessionStorage.removeItem('pending_order_id');
          sessionStorage.removeItem('pending_order_value');
          sessionStorage.removeItem('pending_order_items');
          sessionStorage.removeItem('checkout_initiated');
          sessionStorage.removeItem('checkout_initiated_at');
          clearCart();
        } catch (error) {
          console.error('Error tracking purchase:', error);
        }
      }
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Processing your payment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="mb-6"
        >
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
        </motion.div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Payment Successful!
        </h1>
        
        <p className="text-gray-600 mb-6">
          Thank you for your purchase. You will receive a confirmation email shortly with your order details.
        </p>

        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Return Home
          </Link>
          
          <Link
            href="/artwork"
            className="inline-flex items-center justify-center w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 mr-2" />
            Continue Shopping
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Questions about your order?{' '}
            <Link href="/contact" className="text-gray-900 hover:underline">
              Contact us
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
