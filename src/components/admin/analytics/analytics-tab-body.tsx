'use client'

import type { ReactNode } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { AnalyticsRefreshWrap, AnalyticsTabSkeleton } from '@/components/admin/analytics-tab-status'
import type { AnalyticsResource } from './use-analytics-resource'

type Props<T> = {
  resource: AnalyticsResource<T>
  /** Noun used in the error heading, e.g. "traffic data". */
  label: string
  skeleton?: { statCount?: number; chartRows?: number }
  children: (data: T) => ReactNode
}

/**
 * Uniform loading / error / refresh treatment for a tab's content:
 * skeleton on first load, blocking error with retry when there is nothing to
 * show, and a non-blocking banner when a refresh fails over cached data.
 */
export function AnalyticsTabBody<T>({ resource, label, skeleton, children }: Props<T>) {
  const { data, fetching, error, reload } = resource

  if (!data) {
    if (error) {
      return (
        <div className="admin-dash-card admin-metrics-error" role="alert">
          <AlertCircle className="admin-dash-icon-20" aria-hidden />
          <div className="admin-metrics-error-copy">
            <strong>Couldn&apos;t load {label}</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="admin-dash-button" onClick={reload}>
            <RefreshCw className="admin-dash-icon-16" aria-hidden />
            Try again
          </button>
        </div>
      )
    }
    return <AnalyticsTabSkeleton statCount={skeleton?.statCount ?? 4} chartRows={skeleton?.chartRows ?? 2} />
  }

  return (
    <AnalyticsRefreshWrap refreshing={fetching}>
      {error ? (
        <p className="admin-metrics-stale" role="alert">
          Showing the last successful load — refresh failed: {error}
        </p>
      ) : null}
      <div className="admin-metrics-stack">{children(data)}</div>
    </AnalyticsRefreshWrap>
  )
}
