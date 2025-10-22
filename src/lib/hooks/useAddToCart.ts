import { useCart } from '../contexts/CartContext';
import { CartItem } from '../types/cart';

export function useAddToCart() {
  const { addItem } = useCart();

  const addToCart = (item: Omit<CartItem, 'quantity'>) => {
    addItem(item);
  };

  return { addToCart };
}
