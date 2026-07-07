export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  category?: string;
  description?: string;
  size?: string;
  material?: string;
  /** True when the line is a print/POD fulfillment item (Prodigi). */
  isPrint?: boolean;
  /** Store variant UUID when known (DB-backed catalog). */
  variantId?: string;
  /** Store product UUID when known. */
  productId?: string;
  /** Matches `variants.sku` for fulfillment mapping lookup. */
  variantSku?: string;
  /** Print configuration snapshot at add-to-cart time. */
  frameType?: string;
  printMaterial?: string;
  sizeLabel?: string;
  /** Set or Single edition for bundle print products. */
  printEdition?: 'pair' | 'individual';
  /** Panel id when edition is individual. */
  printPanelId?: string;
  /** Panel label snapshot at add-to-cart time. */
  printPanelLabel?: string;
  /** @deprecated legacy carts — use printPanelId */
  printSide?: 'homme' | 'femme';
  /** Public HTTPS URL of the print image asset (defaults to `image` at fulfillment if relative). */
  assetUrl?: string;
}

export interface CartState {
  items: CartItem[];
  total: number;
  itemCount: number;
}

export interface CartContextType {
  cart: CartState;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}
