import { chartColor } from './format'

export type DonutSlice = { label: string; value: number }

type Props = {
  slices: DonutSlice[]
  formatValue: (value: number) => string
  totalLabel?: string
  emptyText?: string
}

const RADIUS = 78
const STROKE = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function AnalyticsDonutChart({ slices, formatValue, totalLabel = 'Total', emptyText = 'No data in this range yet.' }: Props) {
  const ordered = [...slices].filter((s) => s.value > 0).sort((a, b) => b.value - a.value)
  const total = ordered.reduce((sum, s) => sum + s.value, 0)
  if (total === 0) return <p className="admin-metrics-empty">{emptyText}</p>

  const gap = ordered.length > 1 ? 2.5 : 0
  let offset = 0
  const arcs = ordered.map((slice, i) => {
    const length = (slice.value / total) * CIRCUMFERENCE
    const arc = { ...slice, color: chartColor(i), length: Math.max(0, length - gap), offset, percent: (slice.value / total) * 100 }
    offset += length
    return arc
  })

  return (
    <div className="admin-metrics-donut">
      <svg
        viewBox="0 0 200 200"
        className="admin-metrics-donut-svg"
        role="img"
        aria-label={`${totalLabel}: ${formatValue(total)}. ${arcs.map((a) => `${a.label} ${a.percent.toFixed(0)}%`).join(', ')}.`}
      >
        <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="#eef1ef" strokeWidth={STROKE} />
        {arcs.map((arc) => (
          <circle
            key={arc.label}
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke={arc.color}
            strokeWidth={STROKE}
            strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
            strokeDashoffset={-arc.offset}
            transform="rotate(-90 100 100)"
          />
        ))}
        <text x="100" y="96" textAnchor="middle" className="admin-metrics-donut-total">
          {formatValue(total)}
        </text>
        <text x="100" y="116" textAnchor="middle" className="admin-metrics-donut-caption">
          {totalLabel}
        </text>
      </svg>
      <ul className="admin-metrics-legend is-stacked">
        {arcs.map((arc) => (
          <li key={arc.label}>
            <span className="admin-metrics-swatch" style={{ background: arc.color }} aria-hidden />
            <span className="admin-metrics-legend-label">{arc.label}</span>
            <span className="admin-metrics-legend-value">
              {formatValue(arc.value)} · {arc.percent.toFixed(0)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
