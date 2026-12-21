import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { sendSalesConfirmationEmail } from '../../../../lib/resend/email';
import { submitProdigiFulfillment } from '../../../../lib/prodigi/fulfillment';
import { createServiceClient } from '../../../../lib/supabase/service';
import { sendCapiPurchase } from '../../../../lib/facebook-capi/purchase';
import { readOrderDelivery } from '../../../../lib/orders/delivery';
import { recordPaymentAttempt } from '../../../../lib/checkout/payment-attempts';
import { isCompletedSquareOrder, readSquareOrderEvent } from '../../../../lib/square/order-events';
import {
  planCompletedPayment,
  SQUARE_SIGNATURE_HEADER,
  verifySquareSignature,
} from '../../../../lib/square/webhook';
import {
  primarySquareError,
  squareErrorsFromPayment,
} from '../../../../lib/square/payment-errors';

/**
 * Square Webhook Handler
 *
 * The embedded checkout route is the primary path: it marks the order paid, sends the emails and
 * starts fulfilment the moment the card is charged. This webhook confirms the payment afterwards
 * and covers a checkout that crashed after charging. It must be safe to receive the same payment
 * more than once (payment.created + payment.updated, plus Square retries).
 *
 * Webhook Events:
 * - payment.created / payment.updated: COMPLETED -> confirm and finish once; FAILED/CANCELED -> record reason
 * - order.created / order.updated: summary only (order_id + state); COMPLETED marks checkout rows
 *
 * Runs with the service client: the signature check is what authorises the request, and the
 * tables involved (analytics_events, marketing_contacts) are not readable with the anon key.
 */

type SquarePayment = {
  id?: string;
  order_id?: string;
  status?: string;
  amount_money?: { amount?: number; currency?: string };
  buyer_email_address?: string;
  created_at?: string;
  description?: string;
  card_details?: unknown;
};

type EmailItem = { name: string; quantity: number; price: number; size?: string; material?: string };

/**
 * A payment ended as FAILED or CANCELED (declined card, abandoned 3-D Secure, voided by us in
 * the Square dashboard, ...). Keep the Square reason and make sure the order is not left looking
 * like it is still waiting on payment.
 */
async function handleUnsuccessfulPayment(payment: {
  id?: string;
  order_id?: string;
  status: 'FAILED' | 'CANCELED';
  amount_money?: { amount?: number; currency?: string };
  buyer_email_address?: string;
  card_details?: unknown;
}) {
  const supabase = createServiceClient();
  const errors = squareErrorsFromPayment(payment);
  const primary =
    errors.length > 0
      ? primarySquareError(errors)
      : {
          code: `PAYMENT_${payment.status}`,
          category: 'PAYMENT_METHOD_ERROR',
          detail: '',
        };

  console.error('[Square webhook] Payment did not succeed:', {
    paymentId: payment.id,
    orderId: payment.order_id,
    status: payment.status,
    code: primary.code,
    category: primary.category,
    detail: primary.detail,
  });

  if (payment.order_id) {
    // Never downgrade an order that has since been paid (e.g. the shopper retried successfully
    // against the same order, or events arrive out of order).
    const { error: orderError } = await supabase
      .from('orders')
      .update({ status: 'payment_failed' })
      .eq('square_order_id', payment.order_id)
      .in('status', ['initiated', 'payment_pending']);
    if (orderError) {
      console.error('[Square webhook] Failed to mark order as payment_failed:', orderError);
    }

    // The checkout API already stored the reason when it saw the decline directly; don't double up.
    const { data: existing } = await supabase
      .from('payment_attempts')
      .select('id')
      .eq('square_order_id', payment.order_id)
      .eq('source', 'checkout')
      .limit(1);
    if (existing && existing.length > 0) return;
  }

  await recordPaymentAttempt(supabase, {
    outcome: payment.status === 'CANCELED' ? 'canceled' : 'failed',
    source: 'webhook',
    squareOrderId: payment.order_id ?? null,
    squarePaymentId: payment.id ?? null,
    error: primary,
    allErrors: errors,
    amount: payment.amount_money?.amount ? payment.amount_money.amount / 100 : null,
    currency: payment.amount_money?.currency ?? 'USD',
    customerEmail: payment.buyer_email_address ?? null,
  });
}

/**
 * Inserts the order's purchase analytics row. The unique index from migration 028 makes this the
 * "first delivery" claim: only the delivery that inserts it runs the one-time steps.
 */
async function claimPurchase(
  supabase: SupabaseClient,
  params: { orderId: string; orderValue: number; orderCurrency: string; paymentId?: string }
): Promise<boolean> {
  const { data: existing } = await supabase
    .from('analytics_events')
    .select('id')
    .eq('event_type', 'purchase')
    .eq('order_id', params.orderId)
    .limit(1);
  if (existing && existing.length > 0) return false;

  const { error } = await supabase.from('analytics_events').insert({
    event_type: 'purchase',
    order_id: params.orderId,
    order_value: params.orderValue,
    order_currency: params.orderCurrency,
    event_properties: {
      payment_id: params.paymentId,
      payment_status: 'completed',
      completed_at: new Date().toISOString(),
      source: 'square_webhook',
    },
    page_path: '/checkout/success',
    page_title: 'Checkout Success',
  });

  if (!error) return true;
  if (error.code === '23505') return false;
  // Unknown failure: don't risk repeating emails and marketing totals.
  console.error('[Square webhook] could not record purchase row:', error);
  return false;
}

/** Steps that must run exactly once per order. */
async function runOneTimePurchaseSteps(
  supabase: SupabaseClient,
  params: {
    orderId: string;
    orderValue: number;
    orderCurrency: string;
    customerEmail?: string;
    orderDate: Date;
    items: EmailItem[];
  }
) {
  const { orderId, orderValue, orderCurrency, customerEmail, orderDate, items } = params;

  // Mark checkout rows for this order (top-level order_id or JSON path for older rows)
  await supabase
    .from('analytics_events')
    .update({
      order_id: orderId,
      order_value: orderValue,
      order_currency: orderCurrency,
      event_properties: {
        payment_status: 'completed',
        completed_at: new Date().toISOString(),
        source: 'square_webhook_payment_completed',
      },
    })
    .eq('event_type', 'checkout')
    .or(`order_id.eq.${orderId},event_properties->>order_id.eq.${orderId}`);

  if (!customerEmail) return;

  const { error: contactError } = await supabase.rpc('upsert_marketing_contact', {
    p_email: customerEmail,
    p_order_id: orderId,
    p_order_value: orderValue,
    p_order_date: orderDate.toISOString(),
    p_visitor_id: null,
    p_source: 'purchase',
  });
  if (contactError) {
    console.error('Error upserting marketing contact:', contactError);
  }

  // Fetch open abandoned carts before marking recovered (need mailchimp_cart_id)
  const { data: openAbandonments } = await supabase
    .from('abandoned_checkouts')
    .select('id, mailchimp_cart_id')
    .eq('email', customerEmail)
    .is('recovered_at', null);

  const { error: recoveryError } = await supabase.rpc('mark_abandoned_checkout_recovered', {
    p_email: customerEmail,
    p_order_id: orderId,
  });
  if (recoveryError) {
    console.error('Error marking abandoned checkout as recovered:', recoveryError);
  }

  // Mailchimp: delete carts, create order, apply Buyer/VIP tags (fire-and-forget)
  void (async () => {
    try {
      const { isConfigured } = await import('../../../../lib/mailchimp/client');
      if (!isConfigured()) return;

      const { resolveAudienceId } = await import(
        '../../../../lib/mailchimp/resolve-audience'
      );
      const { ensureStore, ensureCustomer, ensureProduct, addOrder, deleteCart, sanitizeId } =
        await import('../../../../lib/mailchimp/ecommerce');
      const { applyPurchaseTags } = await import('../../../../lib/mailchimp/tags');

      const { audienceId, error: audienceError } = await resolveAudienceId(supabase);
      if (!audienceId) {
        console.error('[Mailchimp] purchase sync audience:', audienceError);
        return;
      }

      const store = await ensureStore({ listId: audienceId });
      if (!store.storeId) {
        console.error('[Mailchimp] purchase sync store:', store.error);
        return;
      }

      // Cancel abandoned cart emails
      for (const row of openAbandonments || []) {
        const cartId = row.mailchimp_cart_id || sanitizeId(row.id);
        const del = await deleteCart(store.storeId, cartId);
        if (!del.success) {
          console.error('[Mailchimp] delete cart:', del.error);
        }
      }

      const customer = await ensureCustomer(store.storeId, {
        email: customerEmail,
        optInStatus: true,
      });
      if (!customer.customerId) {
        console.error('[Mailchimp] ensure customer:', customer.error);
        return;
      }

      const orderLines = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const productId = sanitizeId(`order_${orderId}_item_${i}`);
        const variantId = productId;
        await ensureProduct(store.storeId, {
          productId,
          variantId,
          title: item.name || 'Artwork',
          price: item.price || 0,
          quantity: item.quantity || 1,
        });
        orderLines.push({
          id: sanitizeId(`oline_${orderId}_${i}`),
          product_id: productId,
          product_variant_id: variantId,
          quantity: item.quantity || 1,
          price: item.price || 0,
        });
      }

      const orderResult = await addOrder(store.storeId, {
        orderId: sanitizeId(orderId),
        customerId: customer.customerId,
        email: customerEmail,
        currencyCode: orderCurrency || 'USD',
        orderTotal: orderValue,
        lines: orderLines,
        processedAt: orderDate.toISOString(),
        financialStatus: 'paid',
        optInStatus: true,
      });
      if (orderResult.error) {
        console.error('[Mailchimp] add order:', orderResult.error);
      }

      const { data: contact } = await supabase
        .from('marketing_contacts')
        .select('total_spent')
        .eq('email', customerEmail.toLowerCase())
        .maybeSingle();

      const totalSpent = Number(contact?.total_spent) || orderValue;
      const tags = await applyPurchaseTags(audienceId, customerEmail, totalSpent);
      if (!tags.success) {
        console.error('[Mailchimp] purchase tags:', tags.error);
      }
    } catch (err) {
      console.error('[Mailchimp] purchase sync failed:', err);
    }
  })();
}

async function sendSalesEmails(
  supabase: SupabaseClient,
  data: Parameters<typeof sendSalesConfirmationEmail>[0]
) {
  const { data: adminUsers } = await supabase
    .from('admin_users')
    .select('email, display_name, notification_email, receive_sales_emails')
    .eq('receive_sales_emails', true);

  await Promise.allSettled(
    (adminUsers ?? []).map((admin) =>
      sendSalesConfirmationEmail(data, admin.notification_email || admin.email, admin.display_name || undefined)
    )
  );

  if (process.env.DEFAULT_SALES_EMAIL) {
    await sendSalesConfirmationEmail(data, process.env.DEFAULT_SALES_EMAIL);
  }
}

async function handleCompletedPayment(
  payment: SquarePayment & { order_id: string },
  lineItems: Array<{ name?: string; quantity?: string; total_money?: { amount?: number }; variation_name?: string; uid?: string; catalog_object_id?: string }>
) {
  const supabase = createServiceClient();
  const orderId = payment.order_id;
  const orderValue = payment.amount_money?.amount ? payment.amount_money.amount / 100 : 0;
  const orderCurrency = payment.amount_money?.currency || 'USD';
  const customerEmail = payment.buyer_email_address || undefined;
  const paidAt = payment.created_at || new Date().toISOString();

  const { data: orderRow, error: orderLoadError } = await supabase
    .from('orders')
    .select('id, status, customer_email, customer_name, customer_phone, delivery_details')
    .eq('square_order_id', orderId)
    .maybeSingle();
  if (orderLoadError) {
    // Without knowing the order's state we can't tell whether emails already went out.
    throw new Error(`Failed to load order ${orderId}: ${orderLoadError.message}`);
  }

  const purchaseClaimed = await claimPurchase(supabase, {
    orderId,
    orderValue,
    orderCurrency,
    paymentId: payment.id,
  });
  const plan = planCompletedPayment({ orderRow, purchaseClaimed });

  if (plan.orderWrite === 'insert') {
    // Fallback only: the checkout route normally saves the order with its real subtotal/tax/shipping.
    const { error } = await supabase.from('orders').insert({
      square_order_id: orderId,
      square_payment_id: payment.id,
      status: 'paid',
      fulfillment_status: 'new_order',
      customer_email: customerEmail || null,
      total_amount: orderValue,
      subtotal_amount: orderValue,
      tax_amount: 0,
      shipping_amount: 0,
      currency: orderCurrency,
      source: 'embedded_checkout',
      paid_at: paidAt,
    });
    if (error) console.error('[Square webhook] fallback order insert failed:', error);
  } else if (plan.orderWrite === 'mark_paid') {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'paid', square_payment_id: payment.id, paid_at: paidAt })
      .eq('square_order_id', orderId)
      .neq('status', 'paid');
    if (error) console.error('[Square webhook] mark order paid failed:', error);
  }

  // Idempotent: Prodigi keys on the Square order id, Meta de-duplicates on the event id.
  submitProdigiFulfillment({
    squareOrderId: orderId,
    customerEmail: customerEmail || orderRow?.customer_email || null,
  }).catch((err) => console.error('[Prodigi] fulfillment (webhook) error:', err));

  await sendCapiPurchase(supabase, {
    orderId,
    value: orderValue,
    currency: orderCurrency,
    email: customerEmail || orderRow?.customer_email || null,
    fallbackContentIds: lineItems
      .map((item) => item.catalog_object_id || item.uid)
      .filter((id): id is string => Boolean(id)),
  });

  if (!plan.runOneTimeSteps && !plan.sendSalesEmails) return;

  const items: EmailItem[] =
    lineItems.length > 0
      ? lineItems.map((item) => {
          const quantity = parseInt(item.quantity || '1');
          return {
            name: item.name || 'Unknown Item',
            quantity,
            price: item.total_money?.amount ? item.total_money.amount / 100 / quantity : 0,
            size: item.variation_name || undefined,
          };
        })
      : [{ name: payment.description || 'Order Items', quantity: 1, price: orderValue }];

  if (plan.runOneTimeSteps) {
    await runOneTimePurchaseSteps(supabase, {
      orderId,
      orderValue,
      orderCurrency,
      customerEmail,
      orderDate: new Date(paidAt),
      items,
    });
  }

  if (plan.sendSalesEmails) {
    await sendSalesEmails(supabase, {
      orderId,
      orderValue,
      orderCurrency,
      customerEmail,
      customerName: orderRow?.customer_name || undefined,
      delivery: readOrderDelivery(orderRow?.delivery_details, {
        name: orderRow?.customer_name,
        phone: orderRow?.customer_phone,
      }),
      items,
      paymentId: payment.id,
      paymentDate: new Date().toISOString(),
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();

    const signatureKey = process.env.SQUARE_WEBHOOK_SECRET;
    if (!signatureKey) {
      // 500 so Square keeps retrying until the key is configured, rather than dropping events.
      console.error(
        '[Square webhook] SQUARE_WEBHOOK_SECRET is not set; add the subscription signature key as a Worker secret'
      );
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    const notificationUrl = process.env.SQUARE_WEBHOOK_NOTIFICATION_URL?.trim() || request.url;
    if (!verifySquareSignature(request.headers.get(SQUARE_SIGNATURE_HEADER), notificationUrl, body, signatureKey)) {
      console.error('[Square webhook] invalid signature', {
        verifiedAgainstUrl: notificationUrl,
        hasSignatureHeader: Boolean(request.headers.get(SQUARE_SIGNATURE_HEADER)),
      });
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);

    if (event.type === 'payment.updated' || event.type === 'payment.created') {
      const payment = event.data?.object?.payment as SquarePayment | undefined;

      if (payment && (payment.status === 'FAILED' || payment.status === 'CANCELED')) {
        await handleUnsuccessfulPayment(payment as Parameters<typeof handleUnsuccessfulPayment>[0]);
      } else if (payment && payment.status === 'COMPLETED' && payment.order_id) {
        await handleCompletedPayment(
          payment as SquarePayment & { order_id: string },
          event.data?.object?.order?.line_items || []
        );
      }
    } else if (event.type === 'order.updated' || event.type === 'order.created') {
      // Orders are created as OPEN before the card is charged, so only a COMPLETED order means
      // the sale is done. Acting on OPEN would mark checkouts as completed before payment.
      const order = readSquareOrderEvent(event);
      if (order && isCompletedSquareOrder(order)) {
        const supabase = createServiceClient();
        await supabase
          .from('analytics_events')
          .update({
            event_properties: {
              order_status: 'completed',
              completed_at: new Date().toISOString(),
              source: 'square_webhook_order_updated',
            },
          })
          .eq('event_type', 'checkout')
          .or(`order_id.eq.${order.orderId},event_properties->>order_id.eq.${order.orderId}`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Square webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

// Square requires GET endpoint for webhook verification
export async function GET() {
  return NextResponse.json({ 
    message: 'Square webhook endpoint',
    status: 'active'
  });
}

