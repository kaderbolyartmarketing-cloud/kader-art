import { NextRequest, NextResponse } from 'next/server';
import { SQUARE_CONFIG } from '../../../../lib/square/checkout';
import { createClient } from '../../../../lib/supabase/server';

/**
 * Embedded Checkout API
 * Processes payments using Square's Payments API with tokenized card data
 */

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      sourceId,
      cartItems,
      totalAmount,
      customerEmail,
      customerName,
      deliveryDetails,
    } = await request.json();

    if (!sourceId) {
      return NextResponse.json(
        { error: 'Payment source ID is required' },
        { status: 400 }
      );
    }

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json(
        { error: 'No items in cart' },
        { status: 400 }
      );
    }

    // Validate Square configuration
    if (!SQUARE_CONFIG.accessToken || !SQUARE_CONFIG.locationId) {
      return NextResponse.json(
        { error: 'Payment system not configured' },
        { status: 500 }
      );
    }

    const baseUrl = SQUARE_CONFIG.environment === 'production'
      ? 'https://connect.squareup.com'
      : 'https://connect.squareupsandbox.com';

    // Create order first
    const orderRequest = {
      idempotency_key: `order-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      order: {
        location_id: SQUARE_CONFIG.locationId,
        line_items: cartItems.map((item: { name: string; quantity: number; price: number }) => ({
          name: item.name,
          quantity: item.quantity.toString(),
          base_price_money: {
            amount: Math.round(item.price * 100), // Convert to cents
            currency: 'USD'
          }
        }))
      }
    };

    const orderResponse = await fetch(`${baseUrl}/v2/orders`, {
      method: 'POST',
      headers: {
        'Square-Version': '2025-10-16',
        'Authorization': `Bearer ${SQUARE_CONFIG.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderRequest)
    });

    if (!orderResponse.ok) {
      const errorText = await orderResponse.text();
      throw new Error(`Failed to create order: ${errorText}`);
    }

    const orderData = await orderResponse.json();
    const orderId = orderData.order?.id;

    if (!orderId) {
      throw new Error('Order ID not returned from Square');
    }

    const normalizedDeliveryDetails =
      deliveryDetails && typeof deliveryDetails === 'object' ? deliveryDetails : null;
    const normalizedPhone =
      normalizedDeliveryDetails &&
      typeof normalizedDeliveryDetails.phone === 'string' &&
      normalizedDeliveryDetails.phone.trim()
        ? normalizedDeliveryDetails.phone.trim()
        : null;

    const { error: insertOrderError } = await supabase
      .from('orders')
      .insert({
        square_order_id: orderId,
        status: 'payment_pending',
        customer_email:
          typeof customerEmail === 'string' && customerEmail.trim() ? customerEmail.trim() : null,
        customer_name:
          typeof customerName === 'string' && customerName.trim() ? customerName.trim() : null,
        customer_phone: normalizedPhone,
        delivery_details: normalizedDeliveryDetails,
        cart_items: cartItems,
        subtotal_amount: totalAmount / 100,
        tax_amount: 0,
        shipping_amount: 0,
        total_amount: totalAmount / 100,
        currency: 'USD',
        source: 'embedded_checkout',
      });

    if (insertOrderError) {
      console.error('Failed to create local order record:', insertOrderError);
    }

    // Process payment (include buyer email for receipts when provided)
    const paymentRequest: {
      idempotency_key: string;
      source_id: string;
      amount_money: { amount: number; currency: string };
      order_id: string;
      buyer_email_address?: string;
    } = {
      idempotency_key: `payment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      source_id: sourceId,
      amount_money: {
        amount: totalAmount,
        currency: 'USD'
      },
      order_id: orderId
    };
    if (customerEmail && typeof customerEmail === 'string' && customerEmail.trim()) {
      paymentRequest.buyer_email_address = customerEmail.trim();
    }

    const paymentResponse = await fetch(`${baseUrl}/v2/payments`, {
      method: 'POST',
      headers: {
        'Square-Version': '2025-10-16',
        'Authorization': `Bearer ${SQUARE_CONFIG.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(paymentRequest)
    });

    if (!paymentResponse.ok) {
      const errorText = await paymentResponse.text();
      let errorMessage = `Payment failed: ${paymentResponse.status}`;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.errors?.[0]?.detail || errorMessage;
      } catch {
        errorMessage = errorText || errorMessage;
      }
      
      throw new Error(errorMessage);
    }

    const paymentData = await paymentResponse.json();
    const payment = paymentData.payment;

    if (payment.status !== 'COMPLETED') {
      await supabase
        .from('orders')
        .update({ status: 'payment_failed' })
        .eq('square_order_id', orderId);

      return NextResponse.json(
        { error: `Payment not completed. Status: ${payment.status}` },
        { status: 400 }
      );
    }

    await supabase
      .from('orders')
      .update({
        status: 'paid',
        square_payment_id: payment.id,
        paid_at: new Date().toISOString(),
      })
      .eq('square_order_id', orderId);

    return NextResponse.json({
      success: true,
      orderId,
      paymentId: payment.id,
      status: payment.status
    });

  } catch (error) {
    console.error('Embedded checkout error:', error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Failed to process payment';
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined
      },
      { status: 500 }
    );
  }
}

