import type { ReactNode } from 'react'
import { Info, TriangleAlert } from 'lucide-react'

type Props = {
  tone?: 'info' | 'warning'
  children: ReactNode
}

export function AnalyticsCallout({ tone = 'info', children }: Props) {
  const Icon = tone === 'warning' ? TriangleAlert : Info
  return (
    <div className={`admin-metrics-callout is-${tone}`}>
      <Icon className="admin-dash-icon-16" aria-hidden />
      <div className="admin-metrics-callout-body">{children}</div>
    </div>
  )
}
