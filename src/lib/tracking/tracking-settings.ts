/**
 * Turns the tracking rows in `site_settings` into the values the public site needs.
 *
 * The rows are read with the server-only service client (see `components/tracking-provider.tsx`).
 * `site_settings` is admin-only under RLS, so a visitor's session cannot read these values; that
 * is why the Google and Meta tags were silently missing from the public site.
 */

export const TRACKING_SETTING_KEYS = [
  'gtm_container_id',
  'facebook_pixel_id',
  'tracking_custom_html',
] as const;

export interface TrackingSettingRow {
  setting_key: string;
  setting_value: string | null;
}

export interface TrackingSettings {
  gtmContainerId: string;
  facebookPixelId: string;
  customTrackingHtml: string;
}

export function parseTrackingSettings(rows: readonly TrackingSettingRow[] | null | undefined): TrackingSettings {
  const valueFor = (key: (typeof TRACKING_SETTING_KEYS)[number]): string =>
    rows?.find((row) => row.setting_key === key)?.setting_value?.trim() ?? '';

  return {
    gtmContainerId: valueFor('gtm_container_id'),
    facebookPixelId: valueFor('facebook_pixel_id'),
    customTrackingHtml: valueFor('tracking_custom_html'),
  };
}

export function hasAnyTrackingSetting(settings: TrackingSettings): boolean {
  return !!(settings.gtmContainerId || settings.facebookPixelId || settings.customTrackingHtml);
}
