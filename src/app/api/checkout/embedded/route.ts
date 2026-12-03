import { NextRequest, NextResponse } from 'next/server';
import { SQUARE_CONFIG } from '../../../../lib/square/checkout';
import { createServiceClient } from '../../../../lib/supabase/service';
import { submitProdigiFulfillment } from '../../../../lib/prodigi/fulfillment';
import type { DeliverySnapshot } from '../../../../lib/prodigi/mapper';
import { readMetaAttribution } from '../../../../lib/tracking/meta-attribution';
import {
  sendCustomerOrderConfirmationEmail,
  sendSalesConfirmationEmail,
} from '../../../../lib/resend/email';
import {
  getShippingCentsForCountry,
  normalizeCountryCode,
  subtotalCentsFromCartItems,
} from '../../../../lib/checkout/shipping';

/**
 * Embedded Checkout API
 * Processes payments using Square's Payments API with tokenized card data
 */

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceClient();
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

    const baseDelivery =
      deliveryDetails && typeof deliveryDetails === 'object' && deliveryDetails !== null
        ? (deliveryDetails as Record<string, unknown>)
        : {};

    const countryCode = normalizeCountryCode(
      typeof baseDelivery.countryCode === 'string' ? baseDelivery.countryCode : undefined
    );

    const subtotalCents = subtotalCentsFromCartItems(
      cartItems as Array<{ price: number; quantity: number }>
    );
    const shippingCents = getShippingCentsForCountry(countryCode);
    const expectedTotalCents = subtotalCents + shippingCents;

    const enrichedDelivery: DeliverySnapshot =
      Object.keys(baseDelivery).length > 0
        ? ({ ...baseDelivery, countryCode } as DeliverySnapshot)
        : { countryCode };

    const attribution = readMetaAttribution(request.cookies, request.headers);
    const deliveryForOrder = attribution
      ? { ...enrichedDelivery, attribution }
      : enrichedDelivery;

    if (typeof totalAmount !== 'number' || !Number.isFinite(totalAmount)) {
      return NextResponse.json({ error: 'Invalid order total' }, { status: 400 });
    }
    if (Math.abs(totalAmount - expectedTotalCents) > 1) {
      return NextResponse.json(
        { error: 'Order total does not match. Please refresh the checkout page and try again.' },
        { status: 400 }
      );
    }

    const productLineItems = cartItems.map((item: { name: string; quantity: number; price: number }) => ({
      name: item.name,
      quantity: item.quantity.toString(),
      base_price_money: {
        amount: Math.round(item.price * 100),
        currency: 'USD' as const,
      },
    }));

    const line_items =
      shippingCents > 0
        ? [
            ...productLineItems,
            {
              name: 'Shipping',
              quantity: '1',
              base_price_money: {
                amount: shippingCents,
                currency: 'USD' as const,
              },
            },
          ]
        : productLineItems;

    // Create order first
    const orderRequest = {
      idempotency_key: `order-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      order: {
        location_id: SQUARE_CONFIG.locationId,
        line_items,
      },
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

    const normalizedPhone =
      typeof enrichedDelivery.phone === 'string' && enrichedDelivery.phone.trim()
        ? enrichedDelivery.phone.trim()
        : null;

    const { error: insertOrderError } = await supabase
      .from('orders')
      .insert({
        square_order_id: orderId,
        status: 'payment_pending',
        fulfillment_status: 'new_order',
        customer_email:
          typeof customerEmail === 'string' && customerEmail.trim() ? customerEmail.trim() : null,
        customer_name:
          typeof customerName === 'string' && customerName.trim() ? customerName.trim() : null,
        customer_phone: normalizedPhone,
        // `attribution` carries Meta match signals for the webhook's server-side Purchase event.
        delivery_details: deliveryForOrder,
        cart_items: cartItems,
        subtotal_amount: subtotalCents / 100,
        tax_amount: 0,
        shipping_amount: shippingCents / 100,
        total_amount: expectedTotalCents / 100,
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
        amount: expectedTotalCents,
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
      let squareCode = '';
      let squareCategory = '';

      try {
        const errorJson = JSON.parse(errorText) as {
          errors?: Array<{ detail?: string; code?: string; category?: string }>
        };
        const firstError = errorJson.errors?.[0];
        errorMessage = firstError?.detail || errorMessage;
        squareCode = firstError?.code || '';
        squareCategory = firstError?.category || '';
      } catch {
        errorMessage = errorText || errorMessage;
      }

      console.error('Square payment API failure:', {
        status: paymentResponse.status,
        squareCode,
        squareCategory,
        errorMessage,
      });

      if (squareCode === 'PAN_FAILURE') {
        return NextResponse.json(
          {
            error:
              'Your card was declined by the issuer (PAN_FAILURE). Please try another card or contact your bank.',
          },
          { status: 402 }
        );
      }

      return NextResponse.json(
        {
          error:
            'Payment could not be authorized. Please verify your card details and try again.',
          details: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
        },
        { status: 402 }
      );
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

    const { error: updatePaidError } = await supabase
      .from('orders')
      .update({
        status: 'paid',
        square_payment_id: payment.id,
        paid_at: new Date().toISOString(),
        fulfillment_status: 'new_order',
      })
      .eq('square_order_id', orderId);

    if (updatePaidError) {
      console.error('Failed to mark order as paid:', updatePaidError);
      throw new Error(`Failed to mark order as paid: ${updatePaidError.message}`);
    }

    submitProdigiFulfillment({
      squareOrderId: orderId,
      cartItems,
      customerEmail:
        typeof customerEmail === 'string' && customerEmail.trim() ? customerEmail.trim() : null,
      customerName:
        typeof customerName === 'string' && customerName.trim() ? customerName.trim() : null,
      customerPhone: normalizedPhone,
      deliveryDetails: enrichedDelivery,
    }).catch((err) => console.error('[Prodigi] fulfillment background error:', err));

    const normalizedCustomerEmail =
      typeof customerEmail === 'string' && customerEmail.trim() ? customerEmail.trim() : undefined;
    const normalizedCustomerName =
      typeof customerName === 'string' && customerName.trim() ? customerName.trim() : undefined;
    const orderValue = expectedTotalCents / 100;
    const orderCurrency = 'USD';
    const emailItems = (cartItems as Array<{
      name?: string;
      quantity?: number;
      price?: number;
      size?: string;
      material?: string;
      printMaterial?: string;
    }>).map((item) => ({
      name: item.name || 'Item',
      quantity: typeof item.quantity === 'number' && Number.isFinite(item.quantity) ? item.quantity : 1,
      price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : 0,
      size: item.size,
      material: item.printMaterial || item.material,
    }));

    // Send admin + customer emails as part of successful embedded checkout flow.
    // Webhook remains a secondary path, but checkout success no longer depends on it.
    try {
      const { data: adminUsers } = await supabase
        .from('admin_users')
        .select('email, display_name, notification_email, receive_sales_emails')
        .eq('receive_sales_emails', true);

      if (adminUsers && adminUsers.length > 0) {
        await Promise.allSettled(
          adminUsers.map((admin) =>
            sendSalesConfirmationEmail(
              {
                orderId,
                orderValue,
                orderCurrency,
                customerEmail: normalizedCustomerEmail,
                customerName: normalizedCustomerName,
                items: emailItems,
                paymentId: payment.id,
                paymentDate: new Date().toISOString(),
              },
              admin.notification_email || admin.email,
              admin.display_name || undefined
            )
          )
        );
      }

      if (process.env.DEFAULT_SALES_EMAIL) {
        await sendSalesConfirmationEmail(
          {
            orderId,
            orderValue,
            orderCurrency,
            customerEmail: normalizedCustomerEmail,
            customerName: normalizedCustomerName,
            items: emailItems,
            paymentId: payment.id,
            paymentDate: new Date().toISOString(),
          },
          process.env.DEFAULT_SALES_EMAIL
        );
      }

      if (normalizedCustomerEmail) {
        await sendCustomerOrderConfirmationEmail({
          orderId,
          orderValue,
          orderCurrency,
          customerEmail: normalizedCustomerEmail,
          customerName: normalizedCustomerName,
          items: emailItems,
          paymentDate: new Date().toISOString(),
        });
      }
    } catch (emailError) {
      console.error('Post-payment email send failed:', emailError);
    }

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

