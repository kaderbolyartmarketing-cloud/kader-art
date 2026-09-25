'use client'

import type { ReactNode } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { ANALYTICS_PERIODS } from './use-analytics-timeframe'

type Props = {
  eyebrow: string
  title: string
  subtitle: string
  period: string
  onPeriodChange: (period: string) => void
  children?: ReactNode
}

export function AnalyticsPageHeader({ eyebrow, title, subtitle, period, onPeriodChange, children }: Props) {
  return (
    <header className="admin-dash-header admin-metrics-header">
      <div className="admin-dash-heading">
        <p className="admin-dash-eyebrow">{eyebrow}</p>
        <h1 className="admin-dash-title">{title}</h1>
        <p className="admin-dash-subtitle">{subtitle}</p>
      </div>
      <div className="admin-metrics-controls">
        <span
          className="admin-metrics-chip"
          title="Measured with the storefront's own analytics events (cookie consent required)."
        >
          <ShieldCheck className="admin-dash-icon-14" aria-hidden />
          First-party data
        </span>
        {children}
        <label className="admin-dash-select-wrap">
          <span className="sr-only">Date range</span>
          <select className="admin-dash-select" value={period} onChange={(e) => onPeriodChange(e.target.value)}>
            {ANALYTICS_PERIODS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown className="admin-dash-select-icon" aria-hidden />
        </label>
      </div>
    </header>
  )
}
