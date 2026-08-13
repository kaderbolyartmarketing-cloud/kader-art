/**
 * Resolve Mailchimp audience ID from env and optional site_settings override.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { getEnvAudienceId } from './config';
import { listAudiences } from './client';

export async function resolveAudienceId(
  supabase?: SupabaseClient
): Promise<{ audienceId?: string; error?: string }> {
  let audienceId = getEnvAudienceId();

  if (supabase) {
    const { data: settings } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'mailchimp_audience_id')
      .maybeSingle();
    if (settings?.setting_value) {
      audienceId = String(settings.setting_value).trim();
    }
  }

  if (audienceId) {
    return { audienceId };
  }

  const { audiences, error } = await listAudiences();
  if (error) return { error };
  const lists = audiences || [];
  if (lists.length === 1) {
    return { audienceId: lists[0].id };
  }
  if (lists.length === 0) {
    return { error: 'No Mailchimp audiences found' };
  }
  return {
    error:
      'Multiple Mailchimp audiences found. Set MAILCHIMP_AUDIENCE_ID or site_settings.mailchimp_audience_id.',
  };
}
