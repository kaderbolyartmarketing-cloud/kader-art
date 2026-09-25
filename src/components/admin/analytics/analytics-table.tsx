import type { ReactNode } from 'react'

/**
 * Scrollable data table with a sticky first column. Wide analytics tables
 * (6–7 numeric columns) scroll horizontally on small screens rather than
 * stacking, which keeps the numbers comparable.
 */
export function AnalyticsTable({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="admin-metrics-table-wrap">
      <table className="admin-metrics-table">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

export function AnalyticsTableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="admin-metrics-table-empty">
        {children}
      </td>
    </tr>
  )
}

/** Inline share indicator: value plus a small proportional bar. */
export function AnalyticsShare({ percent }: { percent: number }) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <span className="admin-metrics-share">
      <span className="admin-metrics-share-track" aria-hidden>
        <span className="admin-metrics-share-fill" style={{ width: `${width}%` }} />
      </span>
      <span className="admin-metrics-share-value">{percent.toFixed(1)}%</span>
    </span>
  )
}
