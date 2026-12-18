import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { splitName, validateContactInquiry } from '@/lib/contact/contact-inquiry';
import { sendCapiFormEvent } from '@/lib/facebook-capi/form-event';
import { isConfigured } from '@/lib/mailchimp/client';
import { recordContactInquiry } from '@/lib/mailchimp/contact-inquiry';
import { resolveAudienceId } from '@/lib/mailchimp/resolve-audience';
import {
  getContactNotificationRecipients,
  sendContactInquiryEmail,
} from '@/lib/resend/contact-email';

const FAILURE_MESSAGE =
  'We could not send your message right now. Please try again in a moment, or email us directly.';

/**
 * Public contact form.
 *
 * The message is delivered two ways so one outage does not lose it:
 *  1. Mailchimp: contact + tags + the message as a note (marketing opt-in respected).
 *  2. Email to the sales recipients via Resend, with Reply-To set to the sender.
 * The visitor sees success if at least one of the two worked, and only then is the Meta Lead sent
 * (server side, with the event id the browser pixel uses).
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field. Pretend success so bots move on.
  if (
    body &&
    typeof body === 'object' &&
    typeof (body as { website?: unknown }).website === 'string' &&
    (body as { website: string }).website.trim() !== ''
  ) {
    return NextResponse.json({ success: true });
  }

  const validation = validateContactInquiry(body);
  if (!validation.ok) {
    return NextResponse.json({ error: 'Please check the form', errors: validation.errors }, { status: 400 });
  }
  const { inquiry } = validation;

  try {
    const supabase = createServiceClient();

    const mailchimp = (async () => {
      if (!isConfigured()) return false;
      const { audienceId, error } = await resolveAudienceId(supabase);
      if (!audienceId) {
        console.error('[contact] Mailchimp audience:', error);
        return false;
      }
      const result = await recordContactInquiry(audienceId, inquiry);
      if (!result.success) {
        console.error('[contact] Mailchimp sync failed:', result.error);
        return false;
      }
      if (result.error) console.error('[contact] Mailchimp partial sync:', result.error);

      if (inquiry.marketingOptIn) {
        // Mirror the newsletter signup so the contact shows up in marketing_contacts as opted in.
        const { error: rpcError } = await supabase.rpc('upsert_newsletter_contact', {
          p_email: inquiry.email,
          p_source: 'newsletter',
        });
        if (rpcError) console.error('[contact] marketing_contacts upsert failed:', rpcError.message);
      }
      return true;
    })();

    const email = (async () => {
      const recipients = await getContactNotificationRecipients(supabase);
      if (recipients.length === 0) {
        console.error('[contact] no notification recipients configured');
        return false;
      }
      const results = await Promise.all(recipients.map((to) => sendContactInquiryEmail(inquiry, to)));
      return results.some((r) => r.success);
    })();

    const [savedToMailchimp, emailed] = await Promise.all([
      mailchimp.catch((err) => {
        console.error('[contact] Mailchimp error:', err);
        return false;
      }),
      email.catch((err) => {
        console.error('[contact] notification error:', err);
        return false;
      }),
    ]);

    if (!savedToMailchimp && !emailed) {
      console.error('[contact] message could not be delivered by any channel');
      return NextResponse.json({ error: FAILURE_MESSAGE }, { status: 502 });
    }

    const { FNAME, LNAME } = splitName(inquiry.name);
    await sendCapiFormEvent(supabase, request, {
      eventName: 'Lead',
      eventId: (body as { metaEventId?: unknown }).metaEventId,
      email: inquiry.email,
      firstName: FNAME,
      lastName: LNAME,
      contentName: 'contact',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[contact] unexpected error:', error);
    return NextResponse.json({ error: FAILURE_MESSAGE }, { status: 500 });
  }
}
