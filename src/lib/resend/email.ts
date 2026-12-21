import { Resend } from 'resend';
import type { OrderDelivery } from '../orders/delivery';

// Lazy initialization - only create Resend client when needed
function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new Resend(apiKey);
}

export interface SalesConfirmationEmailData {
  orderId: string;
  orderValue: number;
  orderCurrency: string;
  customerEmail?: string;
  customerName?: string;
  /** Where to ship the order; shown to the team so they can process it. */
  delivery?: OrderDelivery | null;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    size?: string;
    material?: string;
  }>;
  paymentId?: string;
  paymentDate: string;
}

export interface CustomerOrderConfirmationEmailData {
  orderId: string;
  orderValue: number;
  orderCurrency: string;
  customerEmail: string;
  customerName?: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    size?: string;
    material?: string;
  }>;
  paymentDate: string;
}

/**
 * Send sales confirmation email to admin users
 */
export async function sendSalesConfirmationEmail(
  salesData: SalesConfirmationEmailData,
  recipientEmail: string,
  recipientName?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured');
      return { success: false, error: 'Email service not configured' };
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@updates.kaderboly.art';
    const fromName = process.env.RESEND_FROM_NAME || 'Kader Boly Art';

    // Format order value
    const formattedValue = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: salesData.orderCurrency || 'USD',
    }).format(salesData.orderValue);

    // Format items list
    const itemsList = salesData.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          ${item.name}${item.size ? ` (${item.size})` : ''}${item.material ? ` - ${item.material}` : ''}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
          ${new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: salesData.orderCurrency || 'USD',
          }).format(item.price)}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
          ${new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: salesData.orderCurrency || 'USD',
          }).format(item.price * item.quantity)}
        </td>
      </tr>
    `
      )
      .join('');

    const deliveryHtml = salesData.delivery
      ? `
    <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
      <h2 style="font-size: 18px; margin-top: 0; margin-bottom: 15px; color: #111827;">Delivery Details</h2>
      <p style="margin: 0; color: #111827; line-height: 1.6;">
        ${[salesData.delivery.recipient, ...salesData.delivery.addressLines]
          .filter((line): line is string => Boolean(line))
          .map((line, index) => (index === 0 && salesData.delivery?.recipient ? `<strong>${escapeHtmlForEmail(line)}</strong>` : escapeHtmlForEmail(line)))
          .join('<br>')}
      </p>
      ${salesData.delivery.phone ? `<p style="margin: 12px 0 0; color: #111827;"><span style="color: #6b7280; font-weight: 500;">Phone:</span> ${escapeHtmlForEmail(salesData.delivery.phone)}</p>` : ''}
    </div>
    `
      : '';

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Sale Confirmation</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">🎨 New Sale Confirmation</h1>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <p style="font-size: 16px; margin-bottom: 20px;">
      Hello ${recipientName || 'Admin'},
    </p>
    
    <p style="font-size: 16px; margin-bottom: 30px;">
      A new sale has been completed on your art website.
    </p>
    
    <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
      <h2 style="font-size: 18px; margin-top: 0; margin-bottom: 15px; color: #111827;">Order Details</h2>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Order ID:</td>
          <td style="padding: 8px 0; color: #111827; font-weight: 600;">${salesData.orderId}</td>
        </tr>
        ${salesData.paymentId ? `
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Payment ID:</td>
          <td style="padding: 8px 0; color: #111827; font-weight: 600;">${salesData.paymentId}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Order Total:</td>
          <td style="padding: 8px 0; color: #111827; font-weight: 600; font-size: 18px;">${formattedValue}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Date:</td>
          <td style="padding: 8px 0; color: #111827;">${new Date(salesData.paymentDate).toLocaleString('en-US', {
            dateStyle: 'long',
            timeStyle: 'short',
          })}</td>
        </tr>
        ${salesData.customerEmail ? `
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Customer Email:</td>
          <td style="padding: 8px 0; color: #111827;">${salesData.customerEmail}</td>
        </tr>
        ` : ''}
        ${salesData.customerName ? `
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Customer Name:</td>
          <td style="padding: 8px 0; color: #111827;">${salesData.customerName}</td>
        </tr>
        ` : ''}
      </table>
    </div>
    
    ${deliveryHtml}
    <div style="margin-bottom: 30px;">
      <h2 style="font-size: 18px; margin-top: 0; margin-bottom: 15px; color: #111827;">Items Purchased</h2>
      
      <table style="width: 100%; border-collapse: collapse; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <thead>
          <tr style="background: #f9fafb;">
            <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb; font-weight: 600; color: #111827;">Item</th>
            <th style="padding: 12px; text-align: center; border-bottom: 2px solid #e5e7eb; font-weight: 600; color: #111827;">Qty</th>
            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb; font-weight: 600; color: #111827;">Price</th>
            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb; font-weight: 600; color: #111827;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsList}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding: 12px; text-align: right; font-weight: 600; color: #111827; border-top: 2px solid #e5e7eb;">Total:</td>
            <td style="padding: 12px; text-align: right; font-weight: 600; color: #111827; font-size: 18px; border-top: 2px solid #e5e7eb;">${formattedValue}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    
    <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; padding: 15px; margin-bottom: 30px;">
      <p style="margin: 0; color: #166534; font-weight: 500;">
        ✅ Payment completed successfully
      </p>
    </div>
    
    <p style="font-size: 14px; color: #6b7280; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
      This is an automated notification from your Kader Boly Art website.
    </p>
  </div>
</body>
</html>
    `;

    const resend = getResendClient();
    if (!resend) {
      return { success: false, error: 'Email service not configured' };
    }

    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: recipientEmail,
      subject: `🎨 New Sale: ${formattedValue} - Order ${salesData.orderId}`,
      html: emailHtml,
    });

    if (error) {
      console.error('Resend error:', error);
      return { success: false, error: error.message };
    }

    console.log('Sales confirmation email sent:', data);
    return { success: true };
  } catch (error) {
    console.error('Error sending sales confirmation email:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send order confirmation email to the customer.
 */
export async function sendCustomerOrderConfirmationEmail(
  orderData: CustomerOrderConfirmationEmailData
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured');
      return { success: false, error: 'Email service not configured' };
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@updates.kaderboly.art';
    const fromName = process.env.RESEND_FROM_NAME || 'Kader Boly Art';

    const formattedValue = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: orderData.orderCurrency || 'USD',
    }).format(orderData.orderValue);

    const itemsList = orderData.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          ${item.name}${item.size ? ` (${item.size})` : ''}${item.material ? ` - ${item.material}` : ''}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
          ${new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: orderData.orderCurrency || 'USD',
          }).format(item.price * item.quantity)}
        </td>
      </tr>
    `
      )
      .join('');

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #111827; padding: 28px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">Order Confirmed</h1>
  </div>
  <div style="background: #ffffff; padding: 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <p style="font-size: 16px;">Hi ${orderData.customerName || 'there'},</p>
    <p style="font-size: 16px;">Thank you for your purchase. Your order has been confirmed and payment was successful.</p>
    <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0;"><strong>Order ID:</strong> ${orderData.orderId}</p>
      <p style="margin: 0 0 8px 0;"><strong>Total:</strong> ${formattedValue}</p>
      <p style="margin: 0;"><strong>Date:</strong> ${new Date(orderData.paymentDate).toLocaleString('en-US', {
        dateStyle: 'long',
        timeStyle: 'short',
      })}</p>
    </div>
    <table style="width: 100%; border-collapse: collapse; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
      <thead>
        <tr style="background: #f9fafb;">
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Item</th>
          <th style="padding: 12px; text-align: center; border-bottom: 2px solid #e5e7eb;">Qty</th>
          <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsList}
      </tbody>
    </table>
    <p style="font-size: 14px; color: #6b7280; margin-top: 20px;">
      If you have any questions, reply to this email and we will help you.
    </p>
  </div>
</body>
</html>
    `;

    const resend = getResendClient();
    if (!resend) {
      return { success: false, error: 'Email service not configured' };
    }

    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: orderData.customerEmail,
      subject: `Your Order Confirmation - ${orderData.orderId}`,
      html: emailHtml,
    });

    if (error) {
      console.error('Resend customer email error:', error);
      return { success: false, error: error.message };
    }

    console.log('Customer confirmation email sent:', data);
    return { success: true };
  } catch (error) {
    console.error('Error sending customer confirmation email:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export interface OrderFulfillmentStatusEmailData {
  orderNumber: string
  customerEmail: string
  customerName?: string | null
  /** Display label e.g. "Shipped" */
  statusLabel: string
  itemsSummary: string
  orderTotal: number
  currency: string
}

function escapeHtmlForEmail(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Notify customer when an admin updates order fulfillment status.
 */
export async function sendOrderFulfillmentStatusUpdateEmail(
  data: OrderFulfillmentStatusEmailData
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured')
      return { success: false, error: 'Email service not configured' }
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@updates.kaderboly.art'
    const fromName = process.env.RESEND_FROM_NAME || 'Kader Boly Art'

    const formattedTotal = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: data.currency || 'USD',
    }).format(data.orderTotal)

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order update</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #111827; padding: 28px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 22px;">Order status update</h1>
  </div>
  <div style="background: #ffffff; padding: 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <p style="font-size: 16px;">Hi ${escapeHtmlForEmail(data.customerName?.trim() || 'there')},</p>
    <p style="font-size: 16px;">Your order <strong>${escapeHtmlForEmail(data.orderNumber)}</strong> is now: <strong>${escapeHtmlForEmail(data.statusLabel)}</strong>.</p>
    <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0;"><strong>Items:</strong> ${escapeHtmlForEmail(data.itemsSummary)}</p>
      <p style="margin: 0;"><strong>Order total:</strong> ${formattedTotal}</p>
    </div>
    <p style="font-size: 14px; color: #6b7280;">If you have questions, reply to this email.</p>
  </div>
</body>
</html>
    `

    const resend = getResendClient()
    if (!resend) {
      return { success: false, error: 'Email service not configured' }
    }

    const { error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: data.customerEmail,
      subject: `Your order ${data.orderNumber} — ${data.statusLabel}`,
      html: emailHtml,
    })

    if (error) {
      console.error('Resend fulfillment status email error:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Error sending fulfillment status email:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
