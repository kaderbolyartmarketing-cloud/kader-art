'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { chartColor, formatBucketLabel, formatBucketTitle, niceMax } from './format'
import type { Granularity } from './types'

export type LinePoint = { date: string; value: number }

export type LineSeries = {
  key: string
  label: string
  points: LinePoint[]
  color?: string
}

type Props = {
  series: LineSeries[]
  granularity: Granularity
  formatValue: (value: number) => string
  /** Shorter formatter for axis ticks; defaults to `formatValue`. */
  formatTick?: (value: number) => string
  /** Plain-language subject for the accessible description, e.g. "Visits". */
  label: string
  height?: number
  emptyText?: string
}

const PAD = { top: 16, right: 16, bottom: 30 }
const Y_TICKS = 4
const MAX_DOTS = 31

/**
 * Responsive multi-series line chart. Matches the dashboard chart: dashed
 * grid, area fill for a single series, pointer + arrow-key tooltip that
 * lists every series at the hovered bucket.
 */
export function AnalyticsLineChart({
  series,
  granularity,
  formatValue,
  formatTick,
  label,
  height = 260,
  emptyText = 'No data in this range yet.',
}: Props) {
  const id = useId()
  const plotRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    const el = plotRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(240, Math.round(entry.contentRect.width)))
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const tickFormat = formatTick ?? formatValue

  const model = useMemo(() => {
    const visible = series.filter((s) => s.points.length > 0)
    const axis = visible.reduce<LinePoint[]>((longest, s) => (s.points.length > longest.length ? s.points : longest), [])
    const count = axis.length
    const yMax = niceMax(Math.max(0, ...visible.flatMap((s) => s.points.map((p) => p.value))), Y_TICKS)
    const padLeft = Math.max(44, Math.round(tickFormat(yMax).length * 7.2) + 16)
    const innerW = width - padLeft - PAD.right
    const innerH = height - PAD.top - PAD.bottom
    const stepX = count > 1 ? innerW / (count - 1) : 0
    const xAt = (i: number) => padLeft + i * stepX
    const yAt = (v: number) => PAD.top + innerH - (v / yMax) * innerH
    const baseY = PAD.top + innerH

    const lines = visible.map((s, idx) => {
      const coords = s.points.map((p, i) => ({ x: xAt(i), y: yAt(p.value) }))
      const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
      const area = coords.length
        ? `${path} L${coords[coords.length - 1].x.toFixed(1)},${baseY} L${coords[0].x.toFixed(1)},${baseY} Z`
        : ''
      return { ...s, color: s.color ?? chartColor(idx), coords, path, area }
    })

    const ticks = Array.from({ length: Y_TICKS + 1 }, (_, i) => {
      const value = (yMax / Y_TICKS) * i
      return { value, y: yAt(value) }
    })

    const labelTarget = width < 480 ? 4 : width < 800 ? 6 : 8
    const labelCount = Math.min(count, labelTarget)
    const labelIndexes =
      labelCount > 1
        ? [...new Set(Array.from({ length: labelCount }, (_, i) => Math.round((i * (count - 1)) / (labelCount - 1))))]
        : count === 1
          ? [0]
          : []

    const hasData = visible.some((s) => s.points.some((p) => p.value > 0))

    return { axis, count, lines, ticks, labelIndexes, padLeft, stepX, baseY, hasData }
  }, [series, width, height, tickFormat])

  const single = model.lines.length === 1
  const active = activeIndex !== null && activeIndex < model.count ? activeIndex : null

  function indexFromPointer(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * width
    if (model.stepX === 0) return 0
    return Math.min(model.count - 1, Math.max(0, Math.round((x - model.padLeft) / model.stepX)))
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    setActiveIndex((i) => {
      const start = i ?? model.count - 1
      const next = event.key === 'ArrowLeft' ? start - 1 : start + 1
      return Math.min(model.count - 1, Math.max(0, next))
    })
  }

  const activeDate = active !== null ? model.axis[active]?.date : null
  const activeRows =
    active !== null
      ? model.lines.map((line) => ({ key: line.key, label: line.label, color: line.color, value: line.points[active]?.value }))
      : []
  const activeX = active !== null ? model.padLeft + active * model.stepX : 0
  const activeTop =
    active !== null ? Math.min(...model.lines.map((line) => line.coords[active]?.y ?? model.baseY)) : 0

  const summary = model.lines
    .map((line) => `${line.label}: ${formatValue(line.points.reduce((sum, p) => sum + p.value, 0))}`)
    .join('; ')

  return (
    <div className="admin-metrics-line">
      <div
        ref={plotRef}
        className="admin-metrics-line-plot"
        tabIndex={0}
        role="img"
        aria-label={`${label} over time. ${summary}. Use the left and right arrow keys to read individual values.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActiveIndex(null)}
      >
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden
          onPointerMove={(e) => setActiveIndex(indexFromPointer(e))}
          onPointerLeave={() => setActiveIndex(null)}
        >
          {single ? (
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={model.lines[0].color} stopOpacity="0.2" />
                <stop offset="100%" stopColor={model.lines[0].color} stopOpacity="0.02" />
              </linearGradient>
            </defs>
          ) : null}

          {model.ticks.map((t) => (
            <g key={t.value}>
              <line x1={model.padLeft} x2={width - PAD.right} y1={t.y} y2={t.y} className="admin-metrics-line-grid" />
              <text
                x={model.padLeft - 10}
                y={t.y}
                className="admin-metrics-line-axis"
                textAnchor="end"
                dominantBaseline="middle"
              >
                {tickFormat(Math.round(t.value))}
              </text>
            </g>
          ))}

          {model.labelIndexes.map((i) => (
            <text
              key={i}
              x={model.padLeft + i * model.stepX}
              y={height - 6}
              className="admin-metrics-line-axis"
              textAnchor={i === 0 ? 'start' : i === model.count - 1 ? 'end' : 'middle'}
            >
              {formatBucketLabel(model.axis[i].date, granularity)}
            </text>
          ))}

          {single ? <path d={model.lines[0].area} fill={`url(#${id}-fill)`} /> : null}

          {model.lines.map((line) => (
            <path key={line.key} d={line.path} className="admin-metrics-line-path" stroke={line.color} />
          ))}

          {single && model.count <= MAX_DOTS
            ? model.lines[0].coords.map((c, i) => (
                <circle key={i} cx={c.x} cy={c.y} r={2.75} className="admin-metrics-line-dot" fill={model.lines[0].color} />
              ))
            : null}

          {active !== null ? (
            <g>
              <line x1={activeX} x2={activeX} y1={PAD.top} y2={model.baseY} className="admin-metrics-line-guide" />
              {model.lines.map((line) =>
                line.coords[active] ? (
                  <circle
                    key={line.key}
                    cx={line.coords[active].x}
                    cy={line.coords[active].y}
                    r={4.5}
                    className="admin-metrics-line-dot is-active"
                    fill={line.color}
                  />
                ) : null
              )}
            </g>
          ) : null}
        </svg>

        {!model.hasData ? <p className="admin-metrics-line-empty">{emptyText}</p> : null}

        {active !== null && activeDate ? (
          <div className="admin-metrics-line-tooltip" style={{ left: `${(activeX / width) * 100}%`, top: activeTop }}>
            <span className="admin-metrics-line-tooltip-date">{formatBucketTitle(activeDate, granularity)}</span>
            {activeRows.map((row) => (
              <span key={row.key} className="admin-metrics-line-tooltip-row">
                {!single ? <span className="admin-metrics-swatch" style={{ background: row.color }} aria-hidden /> : null}
                {!single ? <span className="admin-metrics-line-tooltip-label">{row.label}</span> : null}
                <span className="admin-metrics-line-tooltip-value">
                  {row.value === undefined ? '—' : formatValue(row.value)}
                </span>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {!single ? (
        <ul className="admin-metrics-legend">
          {model.lines.map((line) => (
            <li key={line.key}>
              <span className="admin-metrics-swatch" style={{ background: line.color }} aria-hidden />
              {line.label}
            </li>
          ))}
        </ul>
      ) : null}

      <p className="sr-only" role="status">
        {active !== null && activeDate
          ? `${formatBucketTitle(activeDate, granularity)}: ${activeRows
              .map((row) => `${row.label} ${row.value === undefined ? 'no data' : formatValue(row.value)}`)
              .join(', ')}`
          : ''}
      </p>
    </div>
  )
}
