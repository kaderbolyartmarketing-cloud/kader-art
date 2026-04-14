/**
 * Short disclaimer shown on admin Analytics pages: charts use Supabase first-party
 * events only; GTM/FB are separate (see TRACKING_PIXELS_GUIDE.md).
 */
export function AnalyticsDataSourceNote() {
  return (
    <p className="admin-analytics-source-note">
      These charts use first-party analytics stored in your database (cookie consent on the storefront).
      Google Tag Manager and Facebook Pixel do not write to this data.
      Sales revenue, units, and order counts on this page use paid rows from the orders table (aligned with checkout);
      sessions and funnel steps still come from analytics_events.
    </p>
  )
}
