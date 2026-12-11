import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { sendSalesConfirmationEmail } from '../../../../lib/resend/email';
import { submitProdigiFulfillment } from '../../../../lib/prodigi/fulfillment';
import crypto from 'crypto';
import { createServiceClient } from '../../../../lib/supabase/service';
import { sendFacebookCapiEvent } from '../../../../lib/facebook-capi/client';
import { buildFacebookEventId } from '../../../../lib/tracking/facebook-event-id';
import {
  buildFacebookContents,
  parseCommerceLines,
} from '../../../../lib/tracking/facebook-content';
import { parseMetaAttribution } from '../../../../lib/tracking/meta-attribution';
import { recordPaymentAttempt } from '../../../../lib/checkout/payment-attempts';
import { isCompletedSquareOrder } from '../../../../lib/square/order-events';
import {
  primarySquareError,
  squareErrorsFromPayment,
} from '../../../../lib/square/payment-errors';

/**
 * Square Webhook Handler
 * 
 * Receives webhook events from Square when payments are processed.
 * This allows us to:
 * 1. Confirm completed purchases
 * 2. Update analytics with actual purchase data
 * 3. Calculate true cart abandonment rates
 * 
 * Webhook Events:
 * - payment.created: Payment was created
 * - payment.updated: Payment status changed (COMPLETED -> fulfil; FAILED/CANCELED -> record reason)
 * - order.created: Order was created
 * - order.updated: Order status changed
 */

// Verify Square webhook signature
function verifySquareSignature(
  signature: string,
  url: string,
  body: string,
  webhookSecret: string
): boolean {
  try {
    // Square uses HMAC-SHA256 to sign webhooks
    const hmac = crypto.createHmac('sha256', webhookSecret);
    hmac.update(url + body);
    const computedSignature = hmac.digest('base64');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(computedSignature)
    );
  } catch (error) {
    console.error('Error verifying Square signature:', error);
    return false;
  }
}

async function relayFacebookCapiPurchase(params: {
  orderId: string;
  orderValue: number;
  orderCurrency: string;
  customerEmail?: string | null;
  lineItems: Array<{ uid?: string; catalog_object_id?: string }>;
}) {
  try {
    const supabase = createServiceClient();
    const { data: fbSettings } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', [
        'facebook_pixel_id',
        'facebook_capi_access_token',
        'facebook_capi_test_event_code',
      ]);

    const pixelId = fbSettings?.find((r) => r.setting_key === 'facebook_pixel_id')
      ?.setting_value?.trim();
    const accessToken = fbSettings?.find(
      (r) => r.setting_key === 'facebook_capi_access_token'
    )?.setting_value?.trim();
    const testCode = fbSettings?.find(
      (r) => r.setting_key === 'facebook_capi_test_event_code'
    )?.setting_value?.trim();

    if (!pixelId || !accessToken) return;

    const eventId = buildFacebookEventId('Purchase', params.orderId);

    // The local order row (written at payment time) holds the cart snapshot, delivery details and
    // Meta match signals. Square's webhook line items carry none of these.
    const { data: orderRow } = await supabase
      .from('orders')
      .select('cart_items, customer_name, customer_phone, delivery_details')
      .eq('square_order_id', params.orderId)
      .maybeSingle();

    const built = buildFacebookContents(parseCommerceLines(orderRow?.cart_items));
    const squareContentIds = params.lineItems
      .map((item) => item.catalog_object_id || item.uid)
      .filter(Boolean) as string[];
    const content_ids = built?.content_ids ?? squareContentIds;

    const delivery =
      orderRow?.delivery_details && typeof orderRow.delivery_details === 'object'
        ? (orderRow.delivery_details as Record<string, unknown>)
        : {};
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const attribution = parseMetaAttribution(orderRow?.delivery_details);

    const result = await sendFacebookCapiEvent(
      {
        pixelId,
        accessToken,
        testEventCode: testCode || undefined,
      },
      {
        eventName: 'Purchase',
        eventId,
        actionSource: 'website',
        eventSourceUrl: process.env.NEXT_PUBLIC_SITE_URL
          ? `${process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/checkout/success`
          : undefined,
        customData: {
          value: params.orderValue,
          currency: params.orderCurrency,
          ...(content_ids.length ? { content_ids } : {}),
          ...(built
            ? { contents: built.contents, content_type: built.content_type, num_items: built.num_items }
            : {}),
        },
        userData: {
          email: params.customerEmail || null,
          phone: str(delivery.phone) || str(orderRow?.customer_phone),
          firstName: str(delivery.firstName),
          lastName: str(delivery.lastName),
          country: str(delivery.countryCode),
          city: str(delivery.city),
          state: str(delivery.state),
          zip: str(delivery.zip),
          fbp: attribution?.fbp ?? null,
          fbc: attribution?.fbc ?? null,
          clientIpAddress: attribution?.ip ?? null,
          clientUserAgent: attribution?.userAgent ?? null,
        },
      }
    );

    if (!result.success) {
      console.error('[Facebook CAPI] Purchase failed:', result.error);
    }
  } catch (e) {
    console.error('[Facebook CAPI] Purchase relay error:', e);
  }
}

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

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('x-square-signature');
    const squareSignature = request.headers.get('x-square-hmacsha256-signature');
    
    if (!signature && !squareSignature) {
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 401 }
      );
    }

    const body = await request.text();
    const url = request.url;

    // Get webhook secret from environment
    const webhookSecret = process.env.SQUARE_WEBHOOK_SECRET;
    
    if (!webhookSecret) {
      console.warn('SQUARE_WEBHOOK_SECRET not set - skipping signature verification');
      // In development, allow without verification
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Webhook secret not configured' },
          { status: 500 }
        );
      }
    } else {
      // Verify signature (use the appropriate header)
      const sigToVerify = squareSignature || signature;
      if (!verifySquareSignature(sigToVerify || '', url, body, webhookSecret)) {
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 401 }
        );
      }
    }

    const event = JSON.parse(body);

    // Handle different event types
    if (event.type === 'payment.updated' || event.type === 'payment.created') {
      const payment = event.data?.object?.payment;
      
      if (payment && (payment.status === 'FAILED' || payment.status === 'CANCELED')) {
        await handleUnsuccessfulPayment(payment);
      } else if (payment && payment.status === 'COMPLETED') {
        // Payment completed - update analytics and send emails
        const supabase = await createClient();
        
        // Find the checkout event for this order
        const orderId = payment.order_id;
        
        if (orderId) {
          const orderValue = payment.amount_money?.amount ? payment.amount_money.amount / 100 : 0;
          const orderCurrency = payment.amount_money?.currency || 'USD';

          const checkoutCompletionPatch = {
            order_id: orderId,
            order_value: orderValue,
            order_currency: orderCurrency,
            event_properties: {
              square_payment_id: payment.id,
              payment_status: 'completed',
              completed_at: new Date().toISOString(),
              source: 'square_webhook_payment_completed',
            },
          };

          // Mark checkout rows for this order (top-level order_id or JSON path for older rows)
          await supabase
            .from('analytics_events')
            .update(checkoutCompletionPatch)
            .eq('event_type', 'checkout')
            .or(`order_id.eq.${orderId},event_properties->>order_id.eq.${orderId}`);

          // Also create a purchase event if it doesn't exist
          const { data: existingPurchase } = await supabase
            .from('analytics_events')
            .select('id')
            .eq('event_type', 'purchase')
            .eq('order_id', orderId)
            .maybeSingle();

          // Canonical order finalization (idempotent by square_order_id)
          const customerEmail = payment.buyer_email_address || undefined;
          const { error: upsertOrderError } = await supabase
            .from('orders')
            .upsert(
              {
                square_order_id: orderId,
                square_payment_id: payment.id,
                status: 'paid',
                customer_email: customerEmail || null,
                total_amount: orderValue,
                subtotal_amount: orderValue,
                tax_amount: 0,
                shipping_amount: 0,
                currency: orderCurrency,
                source: 'embedded_checkout',
                paid_at: payment.created_at || new Date().toISOString(),
              },
              { onConflict: 'square_order_id' }
            );

          if (upsertOrderError) {
            console.error('Error upserting canonical order:', upsertOrderError);
          }

          submitProdigiFulfillment({
            squareOrderId: orderId,
            customerEmail: customerEmail || null,
          }).catch((err) => console.error('[Prodigi] fulfillment (webhook) error:', err));

          if (!existingPurchase) {
            // Create purchase event from webhook (same columns as /api/analytics/track + admin sales API)
            await supabase.from('analytics_events').insert({
              event_type: 'purchase',
              order_id: orderId,
              order_value: orderValue,
              order_currency: orderCurrency,
              event_properties: {
                payment_id: payment.id,
                payment_status: 'completed',
                completed_at: new Date().toISOString(),
                source: 'square_webhook',
              },
              page_path: '/checkout/success',
              page_title: 'Checkout Success',
            });
          }

          // Get order details from Square API to extract items
          // For now, we'll get items from the order if available in the webhook
          const order = event.data?.object?.order;
          const lineItems = order?.line_items || [];
          
          // Format items for email
          const emailItems = lineItems.map((item: { name?: string; quantity?: string; total_money?: { amount?: number }; variation_name?: string }) => ({
            name: item.name || 'Unknown Item',
            quantity: parseInt(item.quantity || '1'),
            price: item.total_money?.amount ? item.total_money.amount / 100 / parseInt(item.quantity || '1') : 0,
            size: item.variation_name || undefined,
            material: undefined, // Square doesn't provide this in webhook
          }));

          // If no items from order, create a placeholder
          const items = emailItems.length > 0 ? emailItems : [{
            name: payment.description || 'Order Items',
            quantity: 1,
            price: orderValue,
          }];

          // Awaited (bounded by the CAPI client timeout; errors are swallowed inside) so the
          // serverless function is not frozen before the Graph request completes.
          await relayFacebookCapiPurchase({
            orderId,
            orderValue,
            orderCurrency,
            customerEmail,
            lineItems,
          });

          // Get customer identity if available
          const customerName = undefined; // Square doesn't provide name in payment object

          // Store customer email in marketing_contacts and mark abandoned checkouts as recovered
          if (customerEmail) {
            const orderDate = payment.created_at ? new Date(payment.created_at) : new Date();
            
            // Upsert marketing contact
            const { error: contactError } = await supabase.rpc('upsert_marketing_contact', {
              p_email: customerEmail,
              p_order_id: orderId,
              p_order_value: orderValue,
              p_order_date: orderDate.toISOString(),
              p_visitor_id: null, // Could link via order_id lookup if needed
              p_source: 'purchase'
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

            // Mark any abandoned checkouts with this email as recovered
            const { error: recoveryError } = await supabase.rpc('mark_abandoned_checkout_recovered', {
              p_email: customerEmail,
              p_order_id: orderId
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

          // Get admin users who should receive sales emails
          const { data: adminUsers } = await supabase
            .from('admin_users')
            .select('email, display_name, notification_email, receive_sales_emails')
            .eq('receive_sales_emails', true);

          // Get default email from environment
          const defaultEmail = process.env.DEFAULT_SALES_EMAIL;

          // Send emails to opted-in admins
          if (adminUsers && adminUsers.length > 0) {
            const emailPromises = adminUsers.map(async (admin) => {
              const recipientEmail = admin.notification_email || admin.email;
              const recipientName = admin.display_name || undefined;

              return sendSalesConfirmationEmail(
                {
                  orderId,
                  orderValue,
                  orderCurrency,
                  customerEmail,
                  customerName,
                  items,
                  paymentId: payment.id,
                  paymentDate: new Date().toISOString(),
                },
                recipientEmail,
                recipientName
              );
            });

            await Promise.allSettled(emailPromises);
          }

          // Also send to default email if configured
          if (defaultEmail) {
            await sendSalesConfirmationEmail(
              {
                orderId,
                orderValue,
                orderCurrency,
                customerEmail,
                customerName,
                items,
                paymentId: payment.id,
                paymentDate: new Date().toISOString(),
              },
              defaultEmail
            );
          }
        }
      }
    } else if (event.type === 'order.updated' || event.type === 'order.created') {
      const order = event.data?.object?.order;
      
      // Orders are created as OPEN before the card is charged, so only a COMPLETED order means
      // the sale is done. Acting on OPEN would mark checkouts as completed before payment.
      if (isCompletedSquareOrder(order)) {
        const supabase = await createClient();
        const orderId = order.id;

        // Update checkout events to mark as completed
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
          .or(`order_id.eq.${orderId},event_properties->>order_id.eq.${orderId}`);
      }
    }

    // Return 200 to acknowledge receipt
    return NextResponse.json({ received: true });

  } catch (error) {
    console.error('Square webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

// Square requires GET endpoint for webhook verification
export async function GET() {
  return NextResponse.json({ 
    message: 'Square webhook endpoint',
    status: 'active'
  });
}

