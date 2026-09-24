/** Day buckets and labels follow the studio's local time, not the server's UTC clock. */
export const DASHBOARD_TIME_ZONE = 'America/New_York'

export const DASHBOARD_RANGES = [7, 30, 90] as const
export type DashboardRangeDays = (typeof DASHBOARD_RANGES)[number]

export type DashboardMetricKey = 'product_view' | 'pageview' | 'add_to_cart' | 'orders'

export type DashboardSeries = {
  key: DashboardMetricKey
  label: string
  total: number
  previousTotal: number
  points: number[]
}
