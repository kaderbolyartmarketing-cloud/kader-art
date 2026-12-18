import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { isConfigured } from '../../../lib/mailchimp/client';
import { applyProspectTag } from '../../../lib/mailchimp/tags';
import { resolveAudienceId } from '../../../lib/mailchimp/resolve-audience';
import { createServiceClient } from '../../../lib/supabase/service';
import { sendCapiFormEvent } from '../../../lib/facebook-capi/form-event';

const NEWSLETTER_FORM_NAMES = new Set(['newsletter_footer', 'newsletter_popup']);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Public newsletter signup.
 * Stores contact in marketing_contacts, tags as Prospect in Mailchimp, and sends the Meta
 * CompleteRegistration server side with the event id the browser pixel uses.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const firstName = String(body.firstName || body.first_name || '').trim();
    const lastName = String(body.lastName || body.last_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || !isValidEmail(email)) {
      return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
    }
    if (!firstName || !lastName) {
      return NextResponse.json(
        { error: 'First name and last name are required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { error: upsertError } = await supabase.rpc('upsert_newsletter_contact', {
      p_email: email,
      p_source: 'newsletter',
    });

    if (upsertError) {
      // Fallback if migration not applied yet: insert-or-update without wiping purchase stats
      console.error('upsert_newsletter_contact RPC failed, using direct upsert:', upsertError);
      const { data: existing } = await supabase
        .from('marketing_contacts')
        .select('id, source')
        .eq('email', email)
        .maybeSingle();

      if (existing?.id) {
        const { error: updateError } = await supabase
          .from('marketing_contacts')
          .update({
            consent_marketing: true,
            unsubscribed_at: null,
            source:
              existing.source === 'purchase' ? existing.source : 'newsletter',
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (updateError) {
          console.error('Newsletter marketing_contacts update failed:', updateError);
          return NextResponse.json(
            { error: 'Failed to save subscription' },
            { status: 500 }
          );
        }
      } else {
        const { error: insertError } = await supabase
          .from('marketing_contacts')
          .insert({
            email,
            total_orders: 0,
            total_spent: 0,
            consent_marketing: true,
            source: 'newsletter',
          });
        if (insertError) {
          console.error('Newsletter marketing_contacts insert failed:', insertError);
          return NextResponse.json(
            { error: 'Failed to save subscription' },
            { status: 500 }
          );
        }
      }
    }

    // Mailchimp Prospect tag (best-effort; signup still succeeds if Mailchimp is down)
    let mailchimpSynced = false;
    if (isConfigured()) {
      const { audienceId, error: audienceError } = await resolveAudienceId(supabase);
      if (audienceId) {
        const result = await applyProspectTag(audienceId, email, {
          FNAME: firstName,
          LNAME: lastName,
        });
        mailchimpSynced = result.success;
        if (!result.success) {
          console.error('[Mailchimp] newsletter Prospect tag:', result.error);
        }
      } else if (audienceError) {
        console.error('[Mailchimp] newsletter audience:', audienceError);
      }
    }

    const formName = String(body.formName || '');
    await sendCapiFormEvent(createServiceClient(), request, {
      eventName: 'CompleteRegistration',
      eventId: body.metaEventId,
      email,
      firstName,
      lastName,
      contentName: NEWSLETTER_FORM_NAMES.has(formName) ? formName : 'newsletter',
    });

    return NextResponse.json({
      success: true,
      mailchimpSynced,
    });
  } catch (error) {
    console.error('Newsletter signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
