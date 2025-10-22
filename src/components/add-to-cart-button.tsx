'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, Check } from 'lucide-react';
import { useAddToCart } from '../lib/hooks/useAddToCart';
import { CartItem } from '../lib/types/cart';

interface AddToCartButtonProps {
  item: Omit<CartItem, 'quantity'>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary';
}

export default function AddToCartButton({ 
  item, 
  className = '', 
  size = 'md',
  variant = 'primary'
}: AddToCartButtonProps) {
  const [isAdded, setIsAdded] = useState(false);
  const { addToCart } = useAddToCart();

  const handleAddToCart = () => {
    addToCart(item);
    setIsAdded(true);
    
    // Reset the added state after 2 seconds
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  const variantClasses = {
    primary: 'bg-gray-900 text-white hover:bg-gray-800',
    secondary: 'bg-white text-gray-900 border border-gray-300 hover:bg-gray-50'
  };

  return (
    <motion.button
      onClick={handleAddToCart}
      disabled={isAdded}
      className={`
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${className}
        inline-flex items-center justify-center gap-2
        rounded-lg font-medium
        transition-all duration-200
        disabled:opacity-75 disabled:cursor-not-allowed
        focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
      `}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      {isAdded ? (
        <>
          <Check className="w-4 h-4" />
          Added!
        </>
      ) : (
        <>
          <ShoppingBag className="w-4 h-4" />
          Add to Cart
        </>
      )}
    </motion.button>
  );
}
