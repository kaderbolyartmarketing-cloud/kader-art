import { useId, type ReactNode } from 'react'

type Props = {
  title: string
  meta?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** Remove side padding so tables can bleed to the card edge. */
  flush?: boolean
  className?: string
  children: ReactNode
}

export function AnalyticsPanel({ title, meta, description, actions, flush, className, children }: Props) {
  const headingId = useId()
  return (
    <section
      className={`admin-dash-card admin-metrics-card${flush ? ' is-flush' : ''}${className ? ` ${className}` : ''}`}
      aria-labelledby={headingId}
    >
      <div className="admin-metrics-card-head">
        <div className="admin-metrics-card-heading">
          <h2 id={headingId} className="admin-dash-card-title">
            {title}
          </h2>
          {meta ? <p className="admin-metrics-card-meta">{meta}</p> : null}
        </div>
        {actions ? <div className="admin-metrics-card-actions">{actions}</div> : null}
      </div>
      {description ? <p className="admin-metrics-card-desc">{description}</p> : null}
      {children}
    </section>
  )
}
