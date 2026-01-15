'use client';

import React from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../lib/contexts/CartContext';
import { CartItem } from '../lib/types/cart';

interface ShoppingCartProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ShoppingCart({ isOpen, onClose }: ShoppingCartProps) {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  const handleQuantityChange = (item: CartItem, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(item.id);
    } else {
      updateQuantity(item.id, newQuantity);
    }
  };

  const handleCheckout = async () => {
    try {
      // Mark checkout as initiated to prevent abandonment tracking
      // This is handled via sessionStorage since we're redirecting
      sessionStorage.setItem('checkout_initiated', 'true');
      sessionStorage.setItem('checkout_initiated_at', Date.now().toString());

      // Track checkout event
      if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
        window.KaderBolyAnalytics.trackCheckout({
          cart_value: cart.total,
          cart_items: cart.items.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            ...(item.size && { size: item.size }),
            ...(item.material && { material: item.material }),
          })),
        });
      }

      // Prepare cart items for Square
      const cartItems = cart.items.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        material: item.material
      }));

      // Call our API to create Square checkout
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cartItems }),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { checkoutUrl, orderId } = await response.json();
      
      // Store order data in sessionStorage for purchase tracking
      // Generate a tracking ID if Square doesn't provide one
      const trackingOrderId = orderId || `checkout-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('pending_order_id', trackingOrderId);
      sessionStorage.setItem('pending_order_value', cart.total.toString());
      sessionStorage.setItem('pending_order_items', JSON.stringify(cart.items));
      
      // Redirect to Square checkout
      window.location.href = checkoutUrl;
      
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Unable to proceed to checkout. Please try again.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cart-backdrop"
            onClick={onClose}
          />
          
          {/* Cart Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="cart-panel"
          >
            {/* Header */}
            <div className="cart-header">
              <div className="cart-title">
                <ShoppingBag className="w-5 h-5" />
                <span>Shopping Cart ({cart.itemCount})</span>
              </div>
              <button
                onClick={onClose}
                className="cart-close-button"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Content */}
            <div className="cart-content">
              {cart.items.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingBag className="w-16 h-16 text-gray-300" />
                  <p className="text-gray-500 text-lg">Your cart is empty</p>
                  <p className="text-gray-400 text-sm">Add some beautiful artwork to get started</p>
                </div>
              ) : (
                <>
                  {/* Cart Items */}
                  <div className="cart-items">
                    {cart.items.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="cart-item"
                      >
                        {/* Item Image */}
                        <div className="cart-item-image">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={80}
                              height={80}
                              className="object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                              <ShoppingBag className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="cart-item-details">
                          <h3 className="cart-item-name">{item.name}</h3>
                          {item.size && (
                            <p className="cart-item-size">Size: {item.size}</p>
                          )}
                          {item.material && (
                            <p className="cart-item-material">Material: {item.material}</p>
                          )}
                          <p className="cart-item-price">{formatPrice(item.price)}</p>
                        </div>

                        {/* Quantity Controls */}
                        <div className="cart-item-controls">
                          <div className="quantity-controls">
                            <button
                              onClick={() => handleQuantityChange(item, item.quantity - 1)}
                              className="quantity-button"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="quantity-display">{item.quantity}</span>
                            <button
                              onClick={() => handleQuantityChange(item, item.quantity + 1)}
                              className="quantity-button"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          
                          <button
                            onClick={() => removeItem(item.id)}
                            className="remove-button"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Cart Summary */}
                  <div className="cart-summary">
                    <div className="cart-total">
                      <span className="total-label">Total:</span>
                      <span className="total-amount">{formatPrice(cart.total)}</span>
                    </div>
                    
                    <div className="cart-actions">
                      <button
                        onClick={clearCart}
                        className="clear-cart-button"
                      >
                        Clear Cart
                      </button>
                      <button
                        onClick={handleCheckout}
                        className="checkout-button"
                      >
                        Proceed to Checkout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
