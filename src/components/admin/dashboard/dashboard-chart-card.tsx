'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react'
import type { DashboardMetricKey, DashboardSeries } from '@/lib/admin/dashboard-shared'

const HEIGHT = 220
const PAD = { top: 12, right: 12, bottom: 28, left: 36 }
const Y_TICKS = 4

function niceMax(value: number): number {
  if (value <= Y_TICKS) return Y_TICKS
  const raw = value / Y_TICKS
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
  return step * Y_TICKS
}

function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US', { notation: n >= 10000 ? 'compact' : 'standard' }).format(n)
}

function percentChange(total: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((total - previous) / previous) * 100)
}

export default function DashboardChartCard({
  series,
  dayLabels,
  rangeDays,
}: {
  series: DashboardSeries[]
  dayLabels: string[]
  rangeDays: number
}) {
  const [metric, setMetric] = useState<DashboardMetricKey>('product_view')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [width, setWidth] = useState(640)
  const plotRef = useRef<HTMLDivElement>(null)
  const headingId = useId()

  useEffect(() => {
    const el = plotRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const current = series.find((s) => s.key === metric) ?? series[0]
  const points = current.points
  const change = percentChange(current.total, current.previousTotal)

  const geometry = useMemo(() => {
    const innerW = width - PAD.left - PAD.right
    const innerH = HEIGHT - PAD.top - PAD.bottom
    const yMax = niceMax(Math.max(0, ...points))
    const stepX = points.length > 1 ? innerW / (points.length - 1) : 0
    const coords = points.map((v, i) => ({
      x: PAD.left + i * stepX,
      y: PAD.top + innerH - (v / yMax) * innerH,
    }))
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
    const baseY = PAD.top + innerH
    const area = coords.length
      ? `${line} L${coords[coords.length - 1].x.toFixed(1)},${baseY} L${coords[0].x.toFixed(1)},${baseY} Z`
      : ''
    const ticks = Array.from({ length: Y_TICKS + 1 }, (_, i) => {
      const value = (yMax / Y_TICKS) * i
      return { value, y: PAD.top + innerH - (value / yMax) * innerH }
    })
    const labelCount = Math.min(points.length, width < 480 ? 4 : 7)
    const labelIndexes =
      labelCount > 1
        ? [...new Set(Array.from({ length: labelCount }, (_, i) => Math.round((i * (points.length - 1)) / (labelCount - 1))))]
        : [0]
    return { coords, line, area, ticks, labelIndexes, stepX, baseY }
  }, [points, width])

  const showDots = points.length <= 31
  const active = activeIndex !== null ? geometry.coords[activeIndex] : null

  function indexFromPointer(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * width
    if (geometry.stepX === 0) return 0
    return Math.min(points.length - 1, Math.max(0, Math.round((x - PAD.left) / geometry.stepX)))
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    setActiveIndex((i) => {
      const start = i ?? points.length - 1
      const next = event.key === 'ArrowLeft' ? start - 1 : start + 1
      return Math.min(points.length - 1, Math.max(0, next))
    })
  }

  const metricNoun = current.label.toLowerCase()

  return (
    <section className="admin-dash-card admin-dash-chart-card" aria-labelledby={headingId}>
      <div className="admin-dash-chart-head">
        <div>
          <h2 id={headingId} className="admin-dash-card-title">
            {current.label}
          </h2>
          <div className="admin-dash-chart-summary">
            <span className="admin-dash-chart-total">{formatCount(current.total)}</span>
            <span className="admin-dash-chart-change-wrap">
              {change === null ? (
                <span className="admin-dash-chart-compare">No data for the previous {rangeDays} days</span>
              ) : (
                <>
                  <span
                    className={`admin-dash-chart-change ${
                      change > 0 ? 'is-up' : change < 0 ? 'is-down' : 'is-flat'
                    }`}
                  >
                    {change > 0 ? <ArrowUp className="admin-dash-icon-14" aria-hidden /> : null}
                    {change < 0 ? <ArrowDown className="admin-dash-icon-14" aria-hidden /> : null}
                    {Math.abs(change)}%
                    <span className="sr-only">{change >= 0 ? ' increase' : ' decrease'}</span>
                  </span>
                  <span className="admin-dash-chart-compare">compared to previous {rangeDays} days</span>
                </>
              )}
            </span>
          </div>
        </div>
        <div className="admin-dash-select-wrap">
          <select
            className="admin-dash-select"
            aria-label="Chart metric"
            value={metric}
            onChange={(e) => {
              setMetric(e.target.value as DashboardMetricKey)
              setActiveIndex(null)
            }}
          >
            {series.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown className="admin-dash-select-icon" aria-hidden />
        </div>
      </div>

      <div
        ref={plotRef}
        className="admin-dash-chart-plot"
        tabIndex={0}
        role="img"
        aria-label={`${current.label}: ${current.total} over the last ${rangeDays} days. Use the left and right arrow keys to read daily values.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActiveIndex(null)}
      >
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          aria-hidden
          onPointerMove={(e) => setActiveIndex(indexFromPointer(e))}
          onPointerLeave={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id={`${headingId}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--admin-chart-line)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--admin-chart-line)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {geometry.ticks.map((t) => (
            <g key={t.value}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={t.y}
                y2={t.y}
                className="admin-dash-chart-grid"
              />
              <text x={PAD.left - 10} y={t.y} className="admin-dash-chart-axis" textAnchor="end" dominantBaseline="middle">
                {formatCount(Math.round(t.value))}
              </text>
            </g>
          ))}

          {geometry.labelIndexes.map((i) => (
            <text
              key={i}
              x={geometry.coords[i]?.x ?? PAD.left}
              y={HEIGHT - 6}
              className="admin-dash-chart-axis"
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
            >
              {dayLabels[i]}
            </text>
          ))}

          <path d={geometry.area} fill={`url(#${headingId}-fill)`} />
          <path d={geometry.line} className="admin-dash-chart-line" />

          {showDots
            ? geometry.coords.map((c, i) => (
                <circle key={i} cx={c.x} cy={c.y} r={2.75} className="admin-dash-chart-dot" />
              ))
            : null}

          {active ? (
            <g>
              <line x1={active.x} x2={active.x} y1={PAD.top} y2={geometry.baseY} className="admin-dash-chart-guide" />
              <circle cx={active.x} cy={active.y} r={4.5} className="admin-dash-chart-dot is-active" />
            </g>
          ) : null}
        </svg>

        {active && activeIndex !== null ? (
          <div
            className="admin-dash-chart-tooltip"
            style={{
              left: `${(active.x / width) * 100}%`,
              top: active.y,
            }}
          >
            <span className="admin-dash-chart-tooltip-date">{dayLabels[activeIndex]}</span>
            <span className="admin-dash-chart-tooltip-value">
              {formatCount(points[activeIndex])} {metricNoun}
            </span>
          </div>
        ) : null}
      </div>
      <p className="sr-only" role="status">
        {activeIndex !== null ? `${dayLabels[activeIndex]}: ${points[activeIndex]} ${metricNoun}` : ''}
      </p>
    </section>
  )
}
