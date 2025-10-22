import { NextRequest, NextResponse } from 'next/server';
import { createSquareOrder, createSquareCheckoutLink, SQUARE_CONFIG } from '../../../lib/square/checkout';

export async function POST(request: NextRequest) {
  try {
    const { cartItems } = await request.json();

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json(
        { error: 'No items in cart' },
        { status: 400 }
      );
    }

    // Validate required Square configuration
    if (!SQUARE_CONFIG.applicationId || !SQUARE_CONFIG.accessToken || !SQUARE_CONFIG.locationId) {
      console.error('Square configuration missing:', {
        hasAppId: !!SQUARE_CONFIG.applicationId,
        hasAccessToken: !!SQUARE_CONFIG.accessToken,
        hasLocationId: !!SQUARE_CONFIG.locationId
      });
      
      return NextResponse.json(
        { error: 'Payment system not configured' },
        { status: 500 }
      );
    }

    // Create Square order
    const order = createSquareOrder(cartItems, SQUARE_CONFIG.locationId);

    // Create checkout link
    const checkoutLink = await createSquareCheckoutLink(
      order,
      SQUARE_CONFIG.applicationId,
      SQUARE_CONFIG.accessToken,
      `${request.nextUrl.origin}/checkout/success`
    );

    return NextResponse.json({
      checkoutUrl: checkoutLink.payment_link.url,
      orderId: checkoutLink.payment_link.order_id
    });

  } catch (error) {
    console.error('Checkout error:', error);
    
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
