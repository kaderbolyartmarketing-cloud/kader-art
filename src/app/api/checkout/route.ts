import { NextRequest, NextResponse } from 'next/server';
import { createQuickPayRequest, createQuickPayLink, SQUARE_CONFIG } from '../../../lib/square/checkout';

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
    if (!SQUARE_CONFIG.accessToken || !SQUARE_CONFIG.locationId) {
      console.error('Square configuration missing:', {
        hasAccessToken: !!SQUARE_CONFIG.accessToken,
        hasLocationId: !!SQUARE_CONFIG.locationId
      });
      
      return NextResponse.json(
        { error: 'Payment system not configured. Please check your Square credentials.' },
        { status: 500 }
      );
    }

    // Create Quick Pay request
    const quickPayRequest = createQuickPayRequest(cartItems, SQUARE_CONFIG.locationId);

    // Create Quick Pay checkout link
    const paymentLinkResponse = await createQuickPayLink(
      quickPayRequest,
      SQUARE_CONFIG.accessToken,
      SQUARE_CONFIG.environment
    );

    return NextResponse.json({
      checkoutUrl: paymentLinkResponse.payment_link.url,
      orderId: paymentLinkResponse.payment_link.order_id,
      paymentLinkId: paymentLinkResponse.payment_link.id
    });

  } catch (error) {
    console.error('Checkout error:', error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Failed to create checkout session';
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined
      },
      { status: 500 }
    );
  }
}
