'use client'

/**
 * Skeleton for first load (no cached data). Matches typical analytics stat grids.
 */
export function AnalyticsTabSkeleton({
  statCount = 4,
  chartRows = 1,
}: {
  statCount?: number
  /** Number of wide chart/table placeholder blocks below stats */
  chartRows?: number
}) {
  return (
    <div className="admin-analytics-tab-skeleton" aria-busy="true" aria-label="Loading analytics">
      {statCount > 0 && (
        <div className="admin-analytics-tab-skeleton-stats">
          {Array.from({ length: statCount }).map((_, i) => (
            <div key={i} className="admin-analytics-tab-skeleton-card" />
          ))}
        </div>
      )}
      {Array.from({ length: chartRows }).map((_, i) => (
        <div key={`ch-${i}`} className="admin-analytics-tab-skeleton-chart" />
      ))}
    </div>
  )
}

/**
 * Wraps tab body: shows subtle overlay + spinner while refetching; keeps prior data visible.
 * Overlay uses pointer-events: none so filters still work during refresh.
 */
export function AnalyticsRefreshWrap({
  refreshing,
  children,
}: {
  refreshing: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={
        refreshing
          ? 'admin-analytics-refresh-wrap admin-analytics-refresh-wrap--busy'
          : 'admin-analytics-refresh-wrap'
      }
    >
      {children}
      {refreshing && (
        <div className="admin-analytics-refresh-wrap-overlay" aria-live="polite">
          <span className="admin-analytics-refresh-wrap-spinner" aria-hidden />
        </div>
      )}
    </div>
  )
}
