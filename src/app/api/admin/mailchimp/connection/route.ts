import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { getList, isConfigured, listAudiences } from '../../../../../lib/mailchimp/client';
import { ensureStore, getStore } from '../../../../../lib/mailchimp/ecommerce';
import { getStoreId } from '../../../../../lib/mailchimp/config';

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();

    const supabase = await createClient();

    const fromEnvAudienceId = process.env.MAILCHIMP_AUDIENCE_ID;
    let audienceId = fromEnvAudienceId || '';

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
          storeId: null,
          storeName: null,
          error:
            'Mailchimp is not configured. Set MAILCHIMP_API_KEY and MAILCHIMP_SERVER_PREFIX in your environment.',
        },
        { status: 200 }
      );
    }

    let audienceName: string | null = null;
    let warning: string | undefined;

    if (audienceId) {
      const { list, error } = await getList(audienceId);
      if (!error && list) {
        audienceName = list.name;
      } else {
        audienceId = '';
      }
    }

    if (!audienceId) {
      const { audiences, error } = await listAudiences();
      if (error) {
        return NextResponse.json(
          {
            connected: false,
            audienceId: null,
            audienceName: null,
            storeId: null,
            storeName: null,
            error,
          },
          { status: 200 }
        );
      }
      const lists = audiences || [];

      if (lists.length === 1) {
        audienceId = lists[0].id;
        audienceName = lists[0].name;
        if (fromEnvAudienceId && fromEnvAudienceId !== lists[0].id) {
          warning = `Configured audience ID (${fromEnvAudienceId}) was not found. Using your only audience instead.`;
        }
      } else if (lists.length === 0) {
        return NextResponse.json(
          {
            connected: false,
            audienceId: null,
            audienceName: null,
            storeId: null,
            storeName: null,
            error:
              'No Mailchimp audiences found on this account. Create an audience/list in Mailchimp first.',
          },
          { status: 200 }
        );
      } else {
        return NextResponse.json(
          {
            connected: false,
            audienceId: null,
            audienceName: null,
            storeId: null,
            storeName: null,
            error:
              'Multiple Mailchimp audiences found. Set MAILCHIMP_AUDIENCE_ID or site_settings.mailchimp_audience_id to choose one.',
            availableAudiences: lists,
          },
          { status: 200 }
        );
      }
    }

    let storeId: string | null = getStoreId();
    let storeName: string | null = null;
    const ensured = await ensureStore({ listId: audienceId });
    if (ensured.storeId) {
      storeId = ensured.storeId;
      const storeInfo = await getStore(ensured.storeId);
      storeName = storeInfo.store?.name || null;
    }

    return NextResponse.json(
      {
        connected: true,
        audienceId,
        audienceName,
        storeId,
        storeName,
        storeError: ensured.error || null,
        warning,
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
