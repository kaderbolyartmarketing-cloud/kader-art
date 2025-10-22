// Square Checkout Integration
// This file handles the integration with Square's Checkout API

export interface SquareOrderItem {
  name: string;
  quantity: string;
  base_price_money: {
    amount: number; // Amount in cents
    currency: string;
  };
  variation_name?: string;
  item_type?: string;
}

export interface SquareOrder {
  order: {
    location_id: string;
    line_items: SquareOrderItem[];
    taxes?: Array<{
      name: string;
      percentage: string;
      scope: string;
    }>;
    discounts?: Array<{
      name: string;
      percentage: string;
      scope: string;
    }>;
  };
  idempotency_key: string;
}

export interface SquareCheckoutLink {
  payment_link: {
    id: string;
    url: string;
    long_url: string;
    created_at: string;
    order_id: string;
  };
}

// Convert cart items to Square order format
export function createSquareOrder(
  cartItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    size?: string;
    material?: string;
  }>,
  locationId: string
): SquareOrder {
  const idempotencyKey = `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  const lineItems: SquareOrderItem[] = cartItems.map(item => ({
    name: item.name,
    quantity: item.quantity.toString(),
    base_price_money: {
      amount: Math.round(item.price * 100), // Convert to cents
      currency: 'USD'
    },
    variation_name: item.size ? `Size: ${item.size}` : undefined,
    item_type: 'ITEM'
  }));

  return {
    order: {
      location_id: locationId,
      line_items: lineItems
    },
    idempotency_key: idempotencyKey
  };
}

// Create a Square checkout link
export async function createSquareCheckoutLink(
  order: SquareOrder,
  applicationId: string,
  accessToken: string,
  redirectUrl?: string
): Promise<SquareCheckoutLink> {
  const response = await fetch('https://connect.squareup.com/v2/checkout/payment-links', {
    method: 'POST',
    headers: {
      'Square-Version': '2024-01-18',
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Square-Application-Id': applicationId
    },
    body: JSON.stringify({
      ...order,
      checkout_options: {
        ask_for_shipping_address: true,
        ask_for_email_address: true,
        redirect_url: redirectUrl || `${window.location.origin}/checkout/success`
      }
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Square API error: ${error}`);
  }

  return response.json();
}

// Environment variables for Square configuration
export const SQUARE_CONFIG = {
  applicationId: process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID || '',
  accessToken: process.env.SQUARE_ACCESS_TOKEN || '',
  locationId: process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || '',
  environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox'
};
