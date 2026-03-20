import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { getList, isConfigured } from '../../../../../lib/mailchimp/client';

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();

    const supabase = await createClient();

    const fromEnvAudienceId = process.env.MAILCHIMP_AUDIENCE_ID;
    let audienceId = fromEnvAudienceId || '';
    let audienceName: string | undefined;

    // Optional: allow overriding audience ID from site_settings
    const { data: settings } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .eq('setting_key', 'mailchimp_audience_id')
      .maybeSingle();

    if (settings?.setting_value) {
      audienceId = settings.setting_value;
    }

    if (!isConfigured()) {
      return NextResponse.json(
        {
          connected: false,
          audienceId: audienceId || null,
          audienceName: null,
          error:
            'Mailchimp is not configured. Set MAILCHIMP_API_KEY and MAILCHIMP_SERVER_PREFIX in your environment.',
        },
        { status: 200 }
      );
    }

    if (!audienceId) {
      return NextResponse.json(
        {
          connected: false,
          audienceId: null,
          audienceName: null,
          error:
            'Mailchimp audience ID is not configured. Set MAILCHIMP_AUDIENCE_ID env or site_settings.mailchimp_audience_id.',
        },
        { status: 200 }
      );
    }

    const { list, error } = await getList(audienceId);

    if (error) {
      return NextResponse.json(
        {
          connected: false,
          audienceId,
          audienceName: null,
          error,
        },
        { status: 200 }
      );
    }

    audienceName = list?.name;

    return NextResponse.json(
      {
        connected: true,
        audienceId,
        audienceName,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin Mailchimp connection error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

