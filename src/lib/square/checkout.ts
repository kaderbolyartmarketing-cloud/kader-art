// Square Checkout Integration
// This file handles the integration with Square's Quick Pay Checkout API
import { sanitizeSquareClientString } from './web-payments-env'

export interface SquareQuickPayRequest {
  idempotency_key: string;
  quick_pay: {
    name: string;
    price_money: {
      amount: number; // Amount in cents
      currency: string;
    };
    location_id: string;
  };
}

export interface SquarePaymentLinkResponse {
  payment_link: {
    id: string;
    version: number;
    description: string;
    order_id: string;
    url: string;
    created_at: string;
  };
  related_resources?: {
    orders?: Array<{
      id: string;
      location_id: string;
      state: string;
      total_money: {
        amount: number;
        currency: string;
      };
      line_items?: Array<{
        uid: string;
        name: string;
        quantity: string;
        base_price_money: {
          amount: number;
          currency: string;
        };
        total_money: {
          amount: number;
          currency: string;
        };
      }>;
    }>;
  };
}

// Create a Quick Pay payment link request
export function createQuickPayRequest(
  cartItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    size?: string;
    material?: string;
  }>,
  locationId: string
): SquareQuickPayRequest {
  // Calculate total from all cart items
  const totalAmount = cartItems.reduce(
    (sum, item) => sum + (item.price * item.quantity),
    0
  );

  // Create a descriptive name from cart items
  const itemNames = cartItems.map(item => {
    const parts = [item.name];
    if (item.size) parts.push(`(${item.size})`);
    if (item.quantity > 1) parts.push(`x${item.quantity}`);
    return parts.join(' ');
  });
  
  const paymentName = itemNames.length === 1 
    ? itemNames[0]
    : `Order: ${itemNames.slice(0, 2).join(', ')}${itemNames.length > 2 ? ` +${itemNames.length - 2} more` : ''}`;

  // Generate unique idempotency key
  const idempotencyKey = `quickpay-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  return {
    idempotency_key: idempotencyKey,
    quick_pay: {
      name: paymentName,
      price_money: {
        amount: Math.round(totalAmount * 100), // Convert to cents
        currency: 'USD'
      },
      location_id: locationId
    }
  };
}

// Create a Square Quick Pay checkout link
export async function createQuickPayLink(
  request: SquareQuickPayRequest,
  accessToken: string,
  environment: 'sandbox' | 'production' = 'sandbox'
): Promise<SquarePaymentLinkResponse> {
  const baseUrl = environment === 'production'
    ? 'https://connect.squareup.com'
    : 'https://connect.squareupsandbox.com';

  const response = await fetch(`${baseUrl}/v2/online-checkout/payment-links`, {
    method: 'POST',
    headers: {
      'Square-Version': '2025-10-16',
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(request)
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Square API error: ${response.status} ${response.statusText}`;
    
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.errors?.[0]?.detail || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    
    throw new Error(errorMessage);
  }

  return response.json();
}

function resolveSquareEnvironment(): 'sandbox' | 'production' {
  const explicit =
    process.env.SQUARE_ENVIRONMENT?.trim().toLowerCase() ||
    process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT?.trim().toLowerCase()
  if (explicit === 'production' || explicit === 'sandbox') {
    return explicit
  }
  return process.env.NODE_ENV === 'production' ? 'production' : 'sandbox'
}

// Environment variables for Square configuration
export const SQUARE_CONFIG = {
  accessToken: process.env.SQUARE_ACCESS_TOKEN || '',
  // Use one canonical location variable across client + server.
  locationId: sanitizeSquareClientString(process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID),
  environment: resolveSquareEnvironment(),
};
