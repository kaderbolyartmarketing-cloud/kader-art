import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import {
  addOrUpdateMember,
  getList,
  isConfigured,
  listAudiences,
} from '../../../../../lib/mailchimp/client';

type SyncType = 'marketing_contacts' | 'abandoned_checkouts' | 'both';

interface SyncRequestBody {
  type: SyncType;
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    if (!isConfigured()) {
      return NextResponse.json(
        {
          synced: 0,
          errors: [
            'Mailchimp is not configured. Set MAILCHIMP_API_KEY and MAILCHIMP_SERVER_PREFIX in your environment.',
          ],
        },
        { status: 200 }
      );
    }

    const body = (await request.json()) as SyncRequestBody;
    const type: SyncType = body?.type || 'both';

    const supabase = await createClient();

    const fromEnvAudienceId = process.env.MAILCHIMP_AUDIENCE_ID;
    let audienceId = fromEnvAudienceId || '';

    // Optional override from site_settings
    const { data: settings } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .eq('setting_key', 'mailchimp_audience_id')
      .maybeSingle();

    if (settings?.setting_value) {
      audienceId = settings.setting_value;
    }

    if (audienceId) {
      const { list, error } = await getList(audienceId);
      if (error || !list) {
        audienceId = '';
      }
    }

    if (!audienceId) {
      const { audiences, error } = await listAudiences();
      if (error) {
        return NextResponse.json(
          {
            synced: 0,
            errors: [error],
          },
          { status: 200 }
        );
      }
      const lists = audiences || [];
      if (lists.length === 1) {
        audienceId = lists[0].id;
      } else if (lists.length === 0) {
        return NextResponse.json(
          {
            synced: 0,
            errors: ['No Mailchimp audiences found. Create an audience/list in Mailchimp first.'],
          },
          { status: 200 }
        );
      } else {
        return NextResponse.json(
          {
            synced: 0,
            errors: [
              'Multiple Mailchimp audiences found. Set MAILCHIMP_AUDIENCE_ID env or site_settings.mailchimp_audience_id.',
            ],
          },
          { status: 200 }
        );
      }
    }

    if (!audienceId) {
      return NextResponse.json(
        {
          synced: 0,
          errors: [
            'Mailchimp audience ID is not configured. Set MAILCHIMP_AUDIENCE_ID env or site_settings.mailchimp_audience_id.',
          ],
        },
        { status: 200 }
      );
    }

    let synced = 0;
    const errors: string[] = [];

    async function syncMarketingContacts() {
      const { data, error } = await supabase
        .from('marketing_contacts')
        .select('email, consent_marketing, unsubscribed_at')
        .eq('consent_marketing', true)
        .is('unsubscribed_at', null);

      if (error) {
        console.error('Error fetching marketing_contacts for Mailchimp sync:', error);
        errors.push('Failed to fetch marketing contacts');
        return;
      }

      if (!data || data.length === 0) return;

      for (const contact of data) {
        if (!contact.email) continue;
        const result = await addOrUpdateMember(audienceId, {
          email: contact.email,
          status: 'subscribed',
        });
        if (result.success) {
          synced += 1;
        } else if (result.error) {
          errors.push(`Contact ${contact.email}: ${result.error}`);
        }
      }
    }

    async function syncAbandonedCheckouts() {
      const { data, error } = await supabase
        .from('abandoned_checkouts')
        .select('email, consent_marketing, recovered_at')
        .is('recovered_at', null)
        .eq('consent_marketing', true);

      if (error) {
        console.error(
          'Error fetching abandoned_checkouts for Mailchimp sync:',
          error
        );
        errors.push('Failed to fetch abandoned checkouts');
        return;
      }

      if (!data || data.length === 0) return;

      // Deduplicate by email to avoid redundant API calls
      const uniqueEmails = Array.from(
        new Set(
          data
            .map((row) => row.email)
            .filter((email): email is string => !!email)
        )
      );

      for (const email of uniqueEmails) {
        const result = await addOrUpdateMember(audienceId, {
          email,
          status: 'subscribed',
        });
        if (result.success) {
          synced += 1;
        } else if (result.error) {
          errors.push(`Abandoned ${email}: ${result.error}`);
        }
      }
    }

    if (type === 'marketing_contacts' || type === 'both') {
      await syncMarketingContacts();
    }

    if (type === 'abandoned_checkouts' || type === 'both') {
      await syncAbandonedCheckouts();
    }

    return NextResponse.json(
      {
        synced,
        errors,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin Mailchimp sync error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

