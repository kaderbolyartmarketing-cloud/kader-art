import { createServiceClient } from '../lib/supabase/service'
import {
  TRACKING_SETTING_KEYS,
  hasAnyTrackingSetting,
  parseTrackingSettings,
  type TrackingSettingRow,
} from '../lib/tracking/tracking-settings'
import TrackingScripts from './tracking-scripts'

export default async function TrackingProvider() {
  try {
    // Service client, not the visitor's session: site_settings is admin-only under RLS, so an
    // anonymous read returns no rows and the public site would load no tracking at all.
    // Only the three public tracking keys are read here.
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', [...TRACKING_SETTING_KEYS])

    if (error) {
      console.error('Error loading tracking settings:', error.message)
      return null
    }

    const settings = parseTrackingSettings(data as TrackingSettingRow[] | null)

    // Only render if at least one tracking snippet is configured
    if (!hasAnyTrackingSetting(settings)) {
      return null
    }

    return (
      <TrackingScripts
        gtmContainerId={settings.gtmContainerId}
        facebookPixelId={settings.facebookPixelId}
        customTrackingHtml={settings.customTrackingHtml}
      />
    )
  } catch (error) {
    console.error('Error loading tracking settings:', error)
    return null
  }
}
