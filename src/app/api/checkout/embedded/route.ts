import { NextRequest, NextResponse } from 'next/server';
import { SQUARE_CONFIG } from '../../../../lib/square/checkout';
import { createServiceClient } from '../../../../lib/supabase/service';
import { submitProdigiFulfillment } from '../../../../lib/prodigi/fulfillment';
import type { DeliverySnapshot } from '../../../../lib/prodigi/mapper';
import { readMetaAttribution } from '../../../../lib/tracking/meta-attribution';
import { sendCapiPurchase } from '../../../../lib/facebook-capi/purchase';
import { readOrderDelivery } from '../../../../lib/orders/delivery';
import {
  sendCustomerOrderConfirmationEmail,
  sendSalesConfirmationEmail,
} from '../../../../lib/resend/email';
import {
  getShippingCentsForCountry,
  normalizeCountryCode,
  subtotalCentsFromCartItems,
} from '../../../../lib/checkout/shipping';
import { recordPaymentAttempt } from '../../../../lib/checkout/payment-attempts';
import {
  isIntegrationError,
  outcomeForSquareError,
  parseSquareErrorResponse,
  primarySquareError,
  shopperMessageForSquareError,
  squareErrorsFromPayment,
  GENERIC_PAYMENT_MESSAGE,
  TEMPORARY_PROBLEM_MESSAGE,
} from '../../../../lib/square/payment-errors';

const INTERNAL_ERROR_MESSAGE =
  'We could not process your payment. Please try again, or contact us if the problem continues.';
const PAID_BUT_INCOMPLETE_MESSAGE =
  'Your payment was received, but we hit a problem finishing your order. Please do not pay again — contact us and we will sort it out.';

/**
 * Embedded Checkout API
 * Processes payments using Square's Payments API with tokenized card data
 *
 * Failure handling: every failed attempt is logged with its Square error code and order id,
 * stored in `payment_attempts` (with the reason), and answered with a shopper-safe message.
 */

export async function POST(request: NextRequest) {
  // Tracked outside the try block so the catch handler can record what was in flight.
  let squareOrderId: string | null = null;
  let squarePaymentId: string | null = null;
  let attemptEmail: string | null = null;
  let attemptAmount: number | null = null;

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
    attemptEmail =
      typeof customerEmail === 'string' && customerEmail.trim() ? customerEmail.trim() : null;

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
    attemptAmount = expectedTotalCents / 100;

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
      const errors = parseSquareErrorResponse(await orderResponse.text(), orderResponse.status);
      const primary = primarySquareError(errors);
      console.error('[Checkout] Square order creation failed:', {
        status: orderResponse.status,
        errors,
        integrationError: isIntegrationError(primary),
      });
      await recordPaymentAttempt(supabase, {
        outcome: 'error',
        source: 'checkout',
        httpStatus: orderResponse.status,
        error: primary,
        allErrors: errors,
        amount: attemptAmount,
        customerEmail: attemptEmail,
      });
      return NextResponse.json({ error: TEMPORARY_PROBLEM_MESSAGE }, { status: 502 });
    }

    const orderData = await orderResponse.json();
    const orderId = orderData.order?.id;

    if (!orderId) {
      throw new Error('Order ID not returned from Square');
    }
    squareOrderId = orderId;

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
      const errors = parseSquareErrorResponse(await paymentResponse.text(), paymentResponse.status);
      const primary = primarySquareError(errors);

      console.error('[Checkout] Square payment failed:', {
        orderId,
        status: paymentResponse.status,
        code: primary.code,
        category: primary.category,
        detail: primary.detail,
        integrationError: isIntegrationError(primary),
      });

      await supabase
        .from('orders')
        .update({ status: 'payment_failed' })
        .eq('square_order_id', orderId);

      await recordPaymentAttempt(supabase, {
        outcome: outcomeForSquareError(primary),
        source: 'checkout',
        squareOrderId: orderId,
        httpStatus: paymentResponse.status,
        error: primary,
        allErrors: errors,
        amount: attemptAmount,
        customerEmail: attemptEmail,
      });

      return NextResponse.json(
        { error: shopperMessageForSquareError(primary), code: primary.code },
        { status: 402 }
      );
    }

    const paymentData = await paymentResponse.json();
    const payment = paymentData.payment;
    if (payment.status !== 'COMPLETED') {
      const errors = squareErrorsFromPayment(payment);
      const primary =
        errors.length > 0
          ? primarySquareError(errors)
          : { code: `PAYMENT_${payment.status}`, category: 'PAYMENT_METHOD_ERROR', detail: '' };

      console.error('[Checkout] Square payment not completed:', {
        orderId,
        paymentId: payment.id,
        paymentStatus: payment.status,
        code: primary.code,
        detail: primary.detail,
      });

      await supabase
        .from('orders')
        .update({ status: 'payment_failed' })
        .eq('square_order_id', orderId);

      await recordPaymentAttempt(supabase, {
        outcome: payment.status === 'CANCELED' ? 'canceled' : 'failed',
        source: 'checkout',
        squareOrderId: orderId,
        squarePaymentId: payment.id,
        error: primary,
        allErrors: errors,
        amount: attemptAmount,
        customerEmail: attemptEmail,
      });

      return NextResponse.json(
        {
          error: errors.length > 0 ? shopperMessageForSquareError(primary) : GENERIC_PAYMENT_MESSAGE,
          code: primary.code,
        },
        { status: 402 }
      );
    }

    // From here on the card has been charged; any failure below must not tell the shopper to pay again.
    squarePaymentId = payment.id;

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

    await sendCapiPurchase(supabase, {
      orderId,
      value: orderValue,
      currency: orderCurrency,
      email: normalizedCustomerEmail,
      cartItems,
      delivery: enrichedDelivery,
      attribution,
    });

    const delivery = readOrderDelivery(enrichedDelivery, { name: normalizedCustomerName });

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
                delivery,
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
            delivery,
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
    console.error('Embedded checkout error:', {
      orderId: squareOrderId,
      paymentId: squarePaymentId,
      error,
    });

    // Record what was in flight. If a payment id exists, the card WAS charged and only our own
    // follow-up work failed, so the shopper must not be told to pay again.
    // Skipped for failures before checkout started (malformed request bodies, bots), which are noise.
    try {
      if (attemptAmount !== null) {
        await recordPaymentAttempt(createServiceClient(), {
          outcome: 'error',
          source: 'checkout',
          squareOrderId,
          squarePaymentId,
          error: {
            code: squarePaymentId ? 'POST_PAYMENT_ERROR' : 'INTERNAL_ERROR',
            category: 'INTERNAL',
            detail: error instanceof Error ? error.message.slice(0, 500) : 'Unknown error',
          },
          amount: attemptAmount,
          customerEmail: attemptEmail,
        });
      }
    } catch (recordError) {
      console.error('Could not record checkout error:', recordError);
    }

    // Never return raw error text to the shopper; it can contain provider or database details.
    return NextResponse.json(
      {
        error: squarePaymentId ? PAID_BUT_INCOMPLETE_MESSAGE : INTERNAL_ERROR_MESSAGE,
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}
