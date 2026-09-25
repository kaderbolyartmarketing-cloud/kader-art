export type BarItem = {
  label: string
  value: number
  /** Secondary line under the label, e.g. a URL path. */
  detail?: string
}

type Props = {
  items: BarItem[]
  formatValue: (value: number) => string
  limit?: number
  emptyText?: string
}

/**
 * Horizontal ranked bars. Labels stay fully legible at any width, which is
 * why this replaces the old vertical "top N" column charts.
 */
export function AnalyticsBarList({ items, formatValue, limit, emptyText = 'No data in this range yet.' }: Props) {
  const rows = limit ? items.slice(0, limit) : items
  if (rows.length === 0) return <p className="admin-metrics-empty">{emptyText}</p>

  const max = Math.max(1, ...rows.map((item) => item.value))

  return (
    <ol className="admin-metrics-bars">
      {rows.map((item, i) => (
        <li key={`${item.label}-${i}`} className="admin-metrics-bar">
          <div className="admin-metrics-bar-head">
            <span className="admin-metrics-bar-label">
              <span className="admin-metrics-bar-title" title={item.label}>
                {item.label}
              </span>
              {item.detail ? (
                <span className="admin-metrics-bar-detail" title={item.detail}>
                  {item.detail}
                </span>
              ) : null}
            </span>
            <span className="admin-metrics-bar-value">{formatValue(item.value)}</span>
          </div>
          <div className="admin-metrics-bar-track" aria-hidden>
            <div className="admin-metrics-bar-fill" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  )
}
