/**
 * Response shapes for /api/admin/analytics/*. These mirror what the route
 * handlers return today so the pages can drop `any` without changing the API.
 */

export type Granularity = 'daily' | 'weekly' | 'monthly'

export type AnalyticsChange = {
  display: string
  isPositive: boolean
  value?: number
}

export type AnalyticsMetric = {
  value: number
  change: AnalyticsChange
}

export type AnalyticsDateRange = {
  start: string
  end: string
}

export type VisitsPoint = { date: string; visits: number }

/* Traffic ---------------------------------------------------------------- */

export type TrafficOverviewResponse = {
  stats: {
    visits: AnalyticsMetric
    bounce_rate: AnalyticsMetric
    unique_visitors: AnalyticsMetric
    pageviews: AnalyticsMetric
  }
  dateRange: AnalyticsDateRange
  timeSeries: VisitsPoint[]
  topSources: Array<{ source: string; count: number }>
  topDevices: Array<{ device: string; count: number }>
  topBrowsers: Array<{ browser: string; count: number }>
  topOS: Array<{ os: string; count: number }>
}

export type TrafficSourceKey = 'all' | 'direct' | 'social' | 'search' | 'email' | 'referral'

export type TrafficSourcesResponse = {
  stats: {
    visits: number
    revenue: number
    checkouts: number
    conversion_rate: number
    aov: number
    rpv: number
  }
  dateRange: AnalyticsDateRange
  timeSeries: Partial<Record<TrafficSourceKey, VisitsPoint[]>>
  sourcesTable: Array<{
    source: string
    visits: number
    visits_percentage: number
    revenue: number
    revenue_percentage: number
    checkouts: number
    checkouts_percentage: number
    conversion_rate: number
    aov: number
    rpv: number
  }>
}

export type SearchKeywordsResponse = {
  stats: {
    clicks: number
    impressions: number
    click_rate: number
    avg_position: number
  }
  dateRange: AnalyticsDateRange
  timeSeries: Record<string, Array<{ date: string; clicks: number }>>
  keywordsTable: Array<{
    keyword: string
    page: string
    clicks: number
    impressions: number
    click_rate: number
    avg_position: number
  }>
}

export type GeographyResponse = {
  dateRange: AnalyticsDateRange
  totalVisits: number
  countriesTable: Array<{
    country_code: string
    country_name: string
    flag: string
    visits: number
    percentage: number
  }>
}

/* Sales ------------------------------------------------------------------ */

export type SalesOverviewResponse = {
  stats: {
    revenue: AnalyticsMetric
    units_sold: AnalyticsMetric
    checkouts: AnalyticsMetric
    orders: AnalyticsMetric
    conversion_rate: AnalyticsMetric
    aov: AnalyticsMetric
    rpv: AnalyticsMetric
  }
  dateRange: AnalyticsDateRange
  timeSeries: Array<{ date: string; revenue: number }>
  topSources: Array<{ source: string; revenue: number }>
  topDevices: Array<{ device: string; revenue: number }>
  topProducts: Array<{ name: string; revenue: number }>
}

export type SalesProductsResponse = {
  dateRange: AnalyticsDateRange
  topProductsChart: Array<{ label: string; value: number }>
  productsTable: Array<{
    id: string
    name: string
    channel: string
    revenue: number
    units_sold: number
    orders: number
    views: number
    conversion_rate: number
  }>
}

export type FunnelStage = {
  label: string
  value: number
  percentage: number
}

export type PurchaseFunnelResponse = {
  dateRange: AnalyticsDateRange
  funnel: {
    visits: FunnelStage
    viewed_product: FunnelStage
    added_to_cart: FunnelStage
    purchased: FunnelStage
  }
  timeSeries: Array<{
    date: string
    visits?: number
    product_view?: number
    add_to_cart?: number
    purchase?: number
  }>
}

export type AbandonedCartResponse = {
  dateRange: AnalyticsDateRange
  funnel: {
    carts: FunnelStage
    abandoned: FunnelStage
    recoverable: FunnelStage
    emailed: FunnelStage
    recovered: FunnelStage
  }
  timeSeries: Array<{
    date: string
    carts?: number
    abandoned?: number
    recoverable?: number
    emailed?: number
    recovered?: number
  }>
}

/* Engagement ------------------------------------------------------------- */

export type EngagementResponse = {
  dateRange: AnalyticsDateRange
  totalPageviews: number
  pageAverages: {
    time_on_page: number
    bounce_rate: number
    exit_rate: number
    time_on_page_source?: 'measured' | 'session'
  }
  topPagesChart: Array<{ label: string; path?: string; value: number }>
  pagesTable: Array<{
    title: string
    path: string
    views: number
    time_on_page: number
    bounce_rate: number
    exit_rate: number
  }>
  interactionTotals?: {
    form_submits?: number
    button_clicks?: number
    scroll_milestones?: number
  }
  scrollDepthSummary?: Array<{ depth_percent: number; count: number }>
  formConversions?: Array<{ form_name: string; count: number; last_page_path: string }>
  buttonClicks?: Array<{ button_id: string; count: number; label?: string; last_page_path: string }>
}
