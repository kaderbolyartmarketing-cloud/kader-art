export type ChartTimeMode = 'daily' | 'weekly' | 'monthly' | 'custom'

/** Query string for endpoints that accept period + granularity + optional custom range. */
export function buildAdminAnalyticsQueryString(opts: {
  period: string
  chartTimeMode: ChartTimeMode
  customStart: string
  customEnd: string
  customSeriesBucket: 'daily' | 'weekly' | 'monthly'
}): string {
  const p = new URLSearchParams()
  p.set('period', opts.period)
  const customOk =
    opts.chartTimeMode === 'custom' &&
    opts.customStart.trim() &&
    opts.customEnd.trim()
  if (customOk) {
    p.set('start', opts.customStart.trim())
    p.set('end', opts.customEnd.trim())
  }
  const granularity =
    opts.chartTimeMode === 'custom' ? opts.customSeriesBucket : opts.chartTimeMode
  p.set('granularity', granularity)
  return p.toString()
}

/** Geography and other routes that only need date window (no granularity). */
export function buildAdminAnalyticsPeriodQueryString(opts: {
  period: string
  chartTimeMode: ChartTimeMode
  customStart: string
  customEnd: string
}): string {
  const p = new URLSearchParams()
  p.set('period', opts.period)
  const customOk =
    opts.chartTimeMode === 'custom' &&
    opts.customStart.trim() &&
    opts.customEnd.trim()
  if (customOk) {
    p.set('start', opts.customStart.trim())
    p.set('end', opts.customEnd.trim())
  }
  return p.toString()
}
