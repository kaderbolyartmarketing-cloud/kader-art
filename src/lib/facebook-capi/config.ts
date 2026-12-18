import type { SupabaseClient } from '@supabase/supabase-js'
import type { FacebookCapiConfig } from './client'

/**
 * Pixel id, access token and optional test event code from `site_settings`.
 * Must be called with the service client: `site_settings` is admin-only under RLS.
 * Returns null when the Conversions API is not configured.
 */
export async function loadFacebookCapiConfig(
  supabase: SupabaseClient
): Promise<FacebookCapiConfig | null> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['facebook_pixel_id', 'facebook_capi_access_token', 'facebook_capi_test_event_code'])

  if (error) {
    console.error('[Facebook CAPI] could not load settings:', error.message)
    return null
  }

  const value = (key: string) =>
    data?.find((r) => r.setting_key === key)?.setting_value?.toString().trim() || ''

  const pixelId = value('facebook_pixel_id')
  const accessToken = value('facebook_capi_access_token')
  if (!pixelId || !accessToken) return null

  const testEventCode = value('facebook_capi_test_event_code')
  return { pixelId, accessToken, ...(testEventCode ? { testEventCode } : {}) }
}
