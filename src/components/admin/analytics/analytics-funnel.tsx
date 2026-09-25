import { chartColor } from './format'
import type { FunnelStage } from './types'

type Props = {
  stages: FunnelStage[]
}

/**
 * Horizontal funnel: each stage's bar width is its share of the first stage,
 * with the step-to-step conversion spelled out so drop-offs are legible.
 * Colors match the trend chart series in the same tab.
 */
export function AnalyticsFunnel({ stages }: Props) {
  if (stages.length === 0) return null
  const base = stages[0]

  return (
    <ol className="admin-metrics-funnel">
      {stages.map((stage, i) => {
        const previous = i > 0 ? stages[i - 1] : null
        const stepRate = previous && previous.value > 0 ? (stage.value / previous.value) * 100 : null
        const share = base.value > 0 ? (stage.value / base.value) * 100 : stage.percentage
        const width = stage.value > 0 ? Math.max(share, 1.5) : 0

        return (
          <li key={stage.label} className="admin-metrics-funnel-stage">
            <div className="admin-metrics-funnel-copy">
              <span className="admin-metrics-funnel-label">
                <span className="admin-metrics-swatch" style={{ background: chartColor(i) }} aria-hidden />
                {stage.label}
              </span>
              <span className="admin-metrics-funnel-value">{stage.value.toLocaleString('en-US')}</span>
            </div>
            <div className="admin-metrics-funnel-track" aria-hidden>
              <div className="admin-metrics-funnel-fill" style={{ width: `${width}%`, background: chartColor(i) }} />
            </div>
            <div className="admin-metrics-funnel-foot">
              <span>
                {Math.round(share)}% of {base.label.toLowerCase()}
              </span>
              {stepRate !== null ? <span>{Math.round(stepRate)}% from previous step</span> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
