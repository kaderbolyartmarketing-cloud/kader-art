'use client'

import type { ReactNode } from 'react'

type Props = {
  /** Number of data points (e.g. time series length). */
  seriesLength: number
  /** Number of X-axis tick labels. */
  labelCount: number
  /** Classes for the inner plot column (existing chart content styles). */
  innerClassName: string
  children: ReactNode
}

/**
 * Horizontal scroll for long X-axes: keeps Y-axis fixed, expands plot min-width from point count.
 */
export function AnalyticsChartXScroll({
  seriesLength,
  labelCount,
  innerClassName,
  children,
}: Props) {
  const n = Math.max(seriesLength, labelCount, 6)
  const px = Math.max(520, Math.min(3200, n * 38))
  const showHint = n > 10

  return (
    <div className="admin-analytics-chart-x-scroll-wrap">
      <div
        className="admin-analytics-chart-x-scroll"
        role="region"
        aria-label="Chart plot — scroll horizontally when needed"
        tabIndex={0}
      >
        <div
          className={`admin-analytics-chart-x-scroll-inner ${innerClassName}`.trim()}
          style={{ minWidth: `max(100%, ${px}px)` }}
        >
          {children}
        </div>
      </div>
      {showHint ? (
        <p className="admin-analytics-chart-x-scroll-hint">
          <span className="admin-analytics-chart-x-scroll-hint-icon" aria-hidden>
            ↔
          </span>
          Scroll sideways to see all dates
        </p>
      ) : null}
    </div>
  )
}
