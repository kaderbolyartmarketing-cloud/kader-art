'use client'

import { useEffect, useMemo, useState } from 'react'
import { toYmdLocal } from '@/lib/analytics/queries'
import {
  buildAdminAnalyticsPeriodQueryString,
  buildAdminAnalyticsQueryString,
  type ChartTimeMode,
} from '@/lib/analytics/admin-analytics-query'
import type { AnalyticsChartTimeControlsProps } from '@/components/admin/analytics-chart-time-controls'
import type { Granularity } from './types'

export const ANALYTICS_PERIODS = ['Last 7 days', 'Last 30 Days', 'Last 3 months', 'Last 6 months'] as const
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number]

type TimeControlProps = Omit<AnalyticsChartTimeControlsProps, 'selectClassName' | 'showSeriesBucket'>

/**
 * Shared chart-time state (daily / weekly / monthly / custom range) plus the
 * derived query strings each analytics endpoint expects.
 */
export function useAnalyticsTimeframe(period: string) {
  const [chartTimeMode, setChartTimeMode] = useState<ChartTimeMode>('daily')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [customSeriesBucket, setCustomSeriesBucket] = useState<Granularity>('daily')

  // Seed a two-week window the first time the user picks "Custom range".
  useEffect(() => {
    if (chartTimeMode !== 'custom' || (customStart && customEnd)) return
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - 14)
    setCustomStart(toYmdLocal(start))
    setCustomEnd(toYmdLocal(end))
  }, [chartTimeMode, customStart, customEnd])

  const granularity: Granularity = chartTimeMode === 'custom' ? customSeriesBucket : chartTimeMode

  const seriesQuery = useMemo(
    () => buildAdminAnalyticsQueryString({ period, chartTimeMode, customStart, customEnd, customSeriesBucket }),
    [period, chartTimeMode, customStart, customEnd, customSeriesBucket]
  )

  const rangeQuery = useMemo(
    () => buildAdminAnalyticsPeriodQueryString({ period, chartTimeMode, customStart, customEnd }),
    [period, chartTimeMode, customStart, customEnd]
  )

  const controls: TimeControlProps = {
    chartTimeMode,
    onChartTimeModeChange: setChartTimeMode,
    customStart,
    customEnd,
    onCustomStartChange: setCustomStart,
    onCustomEndChange: setCustomEnd,
    customSeriesBucket,
    onCustomSeriesBucketChange: setCustomSeriesBucket,
  }

  return { granularity, seriesQuery, rangeQuery, controls }
}
