'use client'

import { useMemo } from 'react'
import {
  parseYmdLocal,
  validateAnalyticsCustomRange,
} from '@/lib/analytics/queries'
import type { ChartTimeMode } from '@/lib/analytics/admin-analytics-query'

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function daysInMonth(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate()
}

function clampDay(year: number, month1: number, day: number): number {
  return Math.min(day, daysInMonth(year, month1))
}

function YmdTripleRow({
  label,
  valueYmd,
  onChangeYmd,
}: {
  label: string
  valueYmd: string
  onChangeYmd: (v: string) => void
}) {
  const parts = useMemo(() => {
    const p = parseYmdLocal(valueYmd)
    if (p) {
      return { y: p.getFullYear(), m: p.getMonth() + 1, d: p.getDate() }
    }
    const t = new Date()
    return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }
  }, [valueYmd])

  const years = useMemo(() => {
    const cy = new Date().getFullYear()
    return Array.from({ length: 10 }, (_, i) => cy - i)
  }, [])

  const dayCount = daysInMonth(parts.y, parts.m)
  const days = Array.from({ length: dayCount }, (_, i) => i + 1)

  const commit = (y: number, m: number, d: number) => {
    const dd = clampDay(y, m, d)
    onChangeYmd(
      `${y}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
    )
  }

  return (
    <div className="admin-analytics-ymd-row">
      <span className="admin-analytics-ymd-label">{label}</span>
      <div className="admin-analytics-ymd-selects">
        <select
          className="admin-analytics-ymd-select"
          aria-label={`${label} year`}
          value={parts.y}
          onChange={(e) => commit(Number(e.target.value), parts.m, parts.d)}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          className="admin-analytics-ymd-select"
          aria-label={`${label} month`}
          value={parts.m}
          onChange={(e) =>
            commit(parts.y, Number(e.target.value), parts.d)
          }
        >
          {MONTH_LABELS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="admin-analytics-ymd-select"
          aria-label={`${label} day`}
          value={clampDay(parts.y, parts.m, parts.d)}
          onChange={(e) =>
            commit(parts.y, parts.m, Number(e.target.value))
          }
        >
          {days.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export type AnalyticsChartTimeControlsProps = {
  chartTimeMode: ChartTimeMode
  onChartTimeModeChange: (mode: ChartTimeMode) => void
  customStart: string
  customEnd: string
  onCustomStartChange: (v: string) => void
  onCustomEndChange: (v: string) => void
  customSeriesBucket: 'daily' | 'weekly' | 'monthly'
  onCustomSeriesBucketChange: (b: 'daily' | 'weekly' | 'monthly') => void
  selectClassName: string
  /** Hide "Group by" when the API series is daily-only (e.g. abandoned cart trends). */
  showSeriesBucket?: boolean
}

export function AnalyticsChartTimeControls({
  chartTimeMode,
  onChartTimeModeChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
  customSeriesBucket,
  onCustomSeriesBucketChange,
  selectClassName,
  showSeriesBucket = true,
}: AnalyticsChartTimeControlsProps) {
  const rangeError = useMemo(
    () =>
      chartTimeMode === 'custom'
        ? validateAnalyticsCustomRange(customStart, customEnd)
        : null,
    [chartTimeMode, customStart, customEnd]
  )

  return (
    <div className="admin-analytics-time-controls">
      <select
        className={selectClassName}
        value={chartTimeMode}
        onChange={(e) =>
          onChartTimeModeChange(e.target.value as ChartTimeMode)
        }
        aria-label="Chart time grouping"
      >
        <option value="daily">Daily</option>
        <option value="weekly">Weekly</option>
        <option value="monthly">Monthly</option>
        <option value="custom">Custom range</option>
      </select>

      {chartTimeMode === 'custom' && (
        <div className="admin-analytics-custom-panel">
          <YmdTripleRow
            label="From"
            valueYmd={customStart}
            onChangeYmd={onCustomStartChange}
          />
          <YmdTripleRow
            label="To"
            valueYmd={customEnd}
            onChangeYmd={onCustomEndChange}
          />
          {showSeriesBucket && (
            <div className="admin-analytics-ymd-row">
              <span className="admin-analytics-ymd-label">Group by</span>
              <select
                className={`${selectClassName} admin-analytics-bucket-select`}
                value={customSeriesBucket}
                onChange={(e) =>
                  onCustomSeriesBucketChange(
                    e.target.value as 'daily' | 'weekly' | 'monthly'
                  )
                }
                aria-label="Bucket size for custom range"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          )}
          {rangeError && (
            <p className="admin-analytics-custom-error" role="alert">
              {rangeError}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
