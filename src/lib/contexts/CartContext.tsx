'use client';

import React, { createContext, useContext, useReducer, useState, useEffect, useRef } from 'react';
import { CartItem, CartState, CartContextType } from '../types/cart';
import { unifiedTrackAddToCart } from '../tracking/unified-commerce-tracking';

const CartContext = createContext<CartContextType | undefined>(undefined);

type CartAction =
  | { type: 'ADD_ITEM'; payload: Omit<CartItem, 'quantity'> }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'CLEAR_CART' };

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItem = state.items.find(item => item.id === action.payload.id);
      
      if (existingItem) {
        const updatedItems = state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
        return {
          ...state,
          items: updatedItems,
          total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          itemCount: updatedItems.reduce((sum, item) => sum + item.quantity, 0)
        };
      } else {
        const newItem = { ...action.payload, quantity: 1 };
        const updatedItems = [...state.items, newItem];
        return {
          ...state,
          items: updatedItems,
          total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          itemCount: updatedItems.reduce((sum, item) => sum + item.quantity, 0)
        };
      }
    }
    
    case 'REMOVE_ITEM': {
      const updatedItems = state.items.filter(item => item.id !== action.payload);
      return {
        ...state,
        items: updatedItems,
        total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        itemCount: updatedItems.reduce((sum, item) => sum + item.quantity, 0)
      };
    }
    
    case 'UPDATE_QUANTITY': {
      if (action.payload.quantity <= 0) {
        return cartReducer(state, { type: 'REMOVE_ITEM', payload: action.payload.id });
      }
      
      const updatedItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      );
      return {
        ...state,
        items: updatedItems,
        total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        itemCount: updatedItems.reduce((sum, item) => sum + item.quantity, 0)
      };
    }
    
    case 'CLEAR_CART':
      return {
        items: [],
        total: 0,
        itemCount: 0
      };
    
    default:
      return state;
  }
};

const initialState: CartState = {
  items: [],
  total: 0,
  itemCount: 0
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, initialState);
  const [isOpen, setIsOpen] = useState(false);
  const checkoutInitiatedRef = useRef(false);

  // Track cart abandonment when user leaves with items in cart
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Check if checkout was initiated (from sessionStorage)
      const checkoutInitiated = sessionStorage.getItem('checkout_initiated') === 'true';
      const checkoutTime = sessionStorage.getItem('checkout_initiated_at');
      
      // Only track abandonment if:
      // 1. Cart has items
      // 2. Checkout was not initiated (or was initiated more than 5 minutes ago - likely abandoned on Square's page)
      // 3. Analytics is available
      const shouldTrackAbandonment = 
        cart.items.length > 0 &&
        typeof window !== 'undefined' &&
        window.KaderBolyAnalytics &&
        (!checkoutInitiated || (checkoutTime && Date.now() - parseInt(checkoutTime) > 5 * 60 * 1000));

      if (shouldTrackAbandonment) {
        const abandonmentData = {
          cart_value: cart.total,
          cart_items: cart.items.map(item => ({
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
          abandoned_on_square: checkoutInitiated ? true : false, // Track if abandoned on Square's page
        };

        // Track via analytics pixel
        if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
          window.KaderBolyAnalytics.track('cart_abandonment', abandonmentData);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [cart.items, cart.total]);

  // Reset checkout flag when cart is cleared
  useEffect(() => {
    if (cart.items.length === 0) {
      checkoutInitiatedRef.current = false;
    }
  }, [cart.items.length]);

  const addItem = (item: Omit<CartItem, 'quantity'>) => {
    dispatch({ type: 'ADD_ITEM', payload: item });
    
    const cartTotal = [...cart.items, { ...item, quantity: 1 }].reduce(
      (sum, cartItem) => sum + (cartItem.price * cartItem.quantity),
      0
    );
    unifiedTrackAddToCart({
      product_id: item.id,
      product_name: item.name,
      product_price: item.price,
      product_quantity: 1,
      cart_value: cartTotal,
      ...(item.size && { size: item.size }),
      ...(item.material && { material: item.material }),
      ...(item.isPrint != null && { is_print: item.isPrint }),
      ...(item.variantSku && { variant_sku: item.variantSku }),
      ...(item.contentId && { content_id: item.contentId, content_type: 'product' }),
    });
  };

  const removeItem = (id: string) => {
    dispatch({ type: 'REMOVE_ITEM', payload: id });
  };

  const updateQuantity = (id: string, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isOpen,
        setIsOpen
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
