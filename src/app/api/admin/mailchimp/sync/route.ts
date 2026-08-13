import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { isConfigured } from '../../../../../lib/mailchimp/client';
import { resolveAudienceId } from '../../../../../lib/mailchimp/resolve-audience';
import { reconcileContactTags } from '../../../../../lib/mailchimp/tags';
import { pushAbandonedCartToMailchimp } from '../../../../../lib/mailchimp/abandoned-cart';
import { ensureStore } from '../../../../../lib/mailchimp/ecommerce';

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
    const { audienceId, error: audienceError } = await resolveAudienceId(supabase);

    if (!audienceId) {
      return NextResponse.json(
        {
          synced: 0,
          errors: [
            audienceError ||
              'Mailchimp audience ID is not configured. Set MAILCHIMP_AUDIENCE_ID env or site_settings.mailchimp_audience_id.',
          ],
        },
        { status: 200 }
      );
    }

    const store = await ensureStore({ listId: audienceId });
    if (store.error) {
      return NextResponse.json(
        {
          synced: 0,
          errors: [`Failed to ensure ecommerce store: ${store.error}`],
        },
        { status: 200 }
      );
    }

    let synced = 0;
    const errors: string[] = [];

    async function syncMarketingContacts() {
      const { data, error } = await supabase
        .from('marketing_contacts')
        .select('email, source, total_spent, consent_marketing, unsubscribed_at')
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
        const result = await reconcileContactTags(audienceId!, contact.email, {
          source: contact.source,
          totalSpent: Number(contact.total_spent) || 0,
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
        .select(
          'id, email, cart_items, cart_value, consent_marketing, recovered_at, customer_name, mailchimp_cart_id'
        )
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

      // Prefer rows not yet pushed; still allow re-push of all open carts
      for (const row of data) {
        if (!row.email || !row.id) continue;
        const result = await pushAbandonedCartToMailchimp(
          {
            id: row.id,
            email: row.email,
            cart_items: row.cart_items,
            cart_value: Number(row.cart_value) || 0,
            consent_marketing: row.consent_marketing,
            customer_name: row.customer_name,
          },
          { audienceId }
        );

        if (result.cartId) {
          synced += 1;
          if (result.cartId !== row.mailchimp_cart_id) {
            await supabase
              .from('abandoned_checkouts')
              .update({ mailchimp_cart_id: result.cartId })
              .eq('id', row.id);
          }
        } else if (result.error) {
          errors.push(`Abandoned ${row.email}: ${result.error}`);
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
        storeId: store.storeId,
        audienceId,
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
