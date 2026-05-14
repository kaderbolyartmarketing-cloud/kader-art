import { createClient } from '../lib/supabase/server'
import TrackingScripts from './tracking-scripts'

export default async function TrackingProvider() {
  try {
    const supabase = await createClient()
    
    // Fetch tracking pixel settings
    const { data: settings } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', ['gtm_container_id', 'facebook_pixel_id', 'tracking_custom_html'])

    const gtmId = settings?.find(s => s.setting_key === 'gtm_container_id')?.setting_value || ''
    const fbPixelId = settings?.find(s => s.setting_key === 'facebook_pixel_id')?.setting_value || ''
    const customHtml = settings?.find(s => s.setting_key === 'tracking_custom_html')?.setting_value || ''

    // Only render if at least one tracking snippet is configured
    if (!gtmId && !fbPixelId && !customHtml.trim()) {
      return null
    }

    return (
      <TrackingScripts
        gtmContainerId={gtmId}
        facebookPixelId={fbPixelId}
        customTrackingHtml={customHtml}
      />
    )
  } catch (error) {
    console.error('Error loading tracking settings:', error)
    return null
  }
}

