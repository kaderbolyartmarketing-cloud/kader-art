import { parseYmdLocal } from '@/lib/analytics/queries'
import type { Granularity } from './types'

/** Chart palette tuned to the admin green system; index 0 is the primary series. */
export const CHART_COLORS = ['#1f5d3e', '#c9873a', '#4f6fa8', '#b5573f', '#7d6aa6', '#6b8f7d'] as const

export function chartColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length]
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function toLocalDate(value: string): Date {
  return parseYmdLocal(value.slice(0, 10)) ?? new Date(value)
}

/** "Sep 3 – Oct 2, 2026" */
export function formatDateRange(start: string, end: string): string {
  const s = new Date(start)
  const e = new Date(end)
  const sameYear = s.getFullYear() === e.getFullYear()
  const startLabel = s.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
  const endLabel = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `${startLabel} – ${endLabel}`
}

/** Axis label for a series bucket key (YYYY-MM-DD) at the given granularity. */
export function formatBucketLabel(date: string, granularity: Granularity): string {
  const d = toLocalDate(date)
  if (Number.isNaN(d.getTime())) return date
  if (granularity === 'monthly') return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`
}

/** Full label for tooltips ("Week of Sep 3", "September 2026", "Sep 3, 2026"). */
export function formatBucketTitle(date: string, granularity: Granularity): string {
  const d = toLocalDate(date)
  if (Number.isNaN(d.getTime())) return date
  if (granularity === 'monthly') return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const day = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return granularity === 'weekly' ? `Week of ${day}` : day
}

/** Round a max value up to a "nice" number divisible by the tick count. */
export function niceMax(value: number, ticks: number): number {
  if (value <= ticks) return ticks
  const raw = value / ticks
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
  return step * ticks
}

/** "$1.2K" — for axis ticks where full currency strings would collide. */
export function formatCurrencyCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: value >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 1000 ? 1 : 0,
  }).format(value)
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`
}

export function titleCase(value: string): string {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}
