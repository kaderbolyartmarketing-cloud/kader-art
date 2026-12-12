import { Resend } from 'resend';
import type { SupabaseClient } from '@supabase/supabase-js';
import { escapeHtml, type ContactInquiry } from '@/lib/contact/contact-inquiry';

/**
 * Who gets contact-form notifications: admins opted in to sales emails, plus DEFAULT_SALES_EMAIL.
 * Same recipient rules as the sale notifications, de-duplicated.
 */
export async function getContactNotificationRecipients(
  supabase: SupabaseClient
): Promise<string[]> {
  const recipients = new Set<string>();

  const { data: admins, error } = await supabase
    .from('admin_users')
    .select('email, notification_email')
    .eq('receive_sales_emails', true);
  if (error) {
    console.error('[contact] could not load notification recipients:', error.message);
  }
  for (const admin of admins ?? []) {
    const address = (admin.notification_email || admin.email || '').trim().toLowerCase();
    if (address) recipients.add(address);
  }

  const fallback = process.env.DEFAULT_SALES_EMAIL?.trim().toLowerCase();
  if (fallback) recipients.add(fallback);

  return [...recipients];
}

export function buildContactEmailHtml(inquiry: ContactInquiry): string {
  const row = (label: string, value: string) => `
        <tr>
          <td style="padding: 6px 0; color: #6b7280; width: 120px; vertical-align: top;">${label}</td>
          <td style="padding: 6px 0; color: #111827;">${value}</td>
        </tr>`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>New contact message</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">New contact message</h1>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
    ${row('From', escapeHtml(inquiry.name))}
    ${row('Email', `<a href="mailto:${escapeHtml(inquiry.email)}">${escapeHtml(inquiry.email)}</a>`)}
    ${row('Inquiry type', escapeHtml(inquiry.inquiryLabel))}
    ${row('Subject', escapeHtml(inquiry.subject))}
    ${row('Marketing opt-in', inquiry.marketingOptIn ? 'Yes' : 'No')}
  </table>
  <div style="background: #f9fafb; padding: 16px; border-radius: 8px; white-space: pre-wrap;">${escapeHtml(inquiry.message)}</div>
  <p style="color: #6b7280; font-size: 13px; margin-top: 20px;">Reply to this email to respond directly to ${escapeHtml(inquiry.name)}.</p>
</body>
</html>`;
}

/** Email one contact-form message to a recipient. Reply-To is the sender. */
export async function sendContactInquiryEmail(
  inquiry: ContactInquiry,
  recipientEmail: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return { success: false, error: 'Email service not configured' };
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@updates.kaderboly.art';
    const fromName = process.env.RESEND_FROM_NAME || 'Kader Boly Art';

    const { error } = await new Resend(apiKey).emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: recipientEmail,
      replyTo: inquiry.email,
      // Strip line breaks so a crafted subject cannot inject headers.
      subject: `Contact: ${inquiry.inquiryLabel} - ${inquiry.subject.replace(/[\r\n]+/g, ' ')}`,
      html: buildContactEmailHtml(inquiry),
    });

    if (error) {
      console.error('[contact] Resend error:', error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (error) {
    console.error('[contact] email failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
