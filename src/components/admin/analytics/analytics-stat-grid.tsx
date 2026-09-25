import { ArrowDown, ArrowUp } from 'lucide-react'
import type { AnalyticsChange } from './types'

export type StatItem = {
  label: string
  value: string
  change?: AnalyticsChange
  /** Set when an increase is bad (bounce rate, abandonment). */
  invert?: boolean
  hint?: string
}

function direction(change: AnalyticsChange): 'up' | 'down' | 'flat' {
  const numeric = parseFloat(change.display)
  if (Number.isNaN(numeric) || numeric === 0) return 'flat'
  return change.isPositive ? 'up' : 'down'
}

export function AnalyticsStatGrid({ items, dense = false }: { items: StatItem[]; dense?: boolean }) {
  return (
    <ul className={`admin-metrics-stats${dense ? ' is-dense' : ''}`}>
      {items.map((item) => {
        const dir = item.change ? direction(item.change) : null
        const good = dir === 'flat' ? null : item.invert ? dir === 'down' : dir === 'up'
        const tone = dir === 'flat' ? 'is-flat' : good ? 'is-good' : 'is-bad'
        return (
          <li key={item.label} className="admin-dash-card admin-metrics-stat">
            <span className="admin-metrics-stat-label">{item.label}</span>
            <span className="admin-metrics-stat-value">{item.value}</span>
            {item.change && dir ? (
              <span className={`admin-metrics-stat-change ${tone}`}>
                {dir === 'up' ? <ArrowUp className="admin-dash-icon-14" aria-hidden /> : null}
                {dir === 'down' ? <ArrowDown className="admin-dash-icon-14" aria-hidden /> : null}
                {item.change.display.replace(/^[+-]/, '')}
                <span className="sr-only">{dir === 'up' ? ' increase' : dir === 'down' ? ' decrease' : ' no change'}</span>
                <span className="admin-metrics-stat-compare">vs. previous period</span>
              </span>
            ) : item.hint ? (
              <span className="admin-metrics-stat-hint">{item.hint}</span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
