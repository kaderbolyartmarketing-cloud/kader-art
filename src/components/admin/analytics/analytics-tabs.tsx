'use client'

import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'

export type AnalyticsTabDef<T extends string> = { id: T; label: string }

/**
 * Tab state that mirrors to `location.hash` so tabs are deep-linkable and
 * survive refresh. Starts on `fallback` during SSR, then syncs on mount.
 */
export function useHashTab<T extends string>(ids: readonly T[], fallback: T): [T, (id: T) => void] {
  const [active, setActive] = useState<T>(fallback)

  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as T
    if (fromHash && ids.includes(fromHash)) setActive(fromHash)
  }, [ids])

  const select = useCallback(
    (id: T) => {
      setActive(id)
      window.history.replaceState(null, '', `#${id}`)
    },
    []
  )

  return [active, select]
}

type TabsProps<T extends string> = {
  tabs: readonly AnalyticsTabDef<T>[]
  active: T
  onChange: (id: T) => void
  idPrefix: string
  label: string
}

export function AnalyticsTabs<T extends string>({ tabs, active, onChange, idPrefix, label }: TabsProps<T>) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = tabs.findIndex((tab) => tab.id === active)
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = tabs.length - 1
    onChange(tabs[next].id)
    const button = event.currentTarget.querySelector<HTMLButtonElement>(`#${idPrefix}-tab-${tabs[next].id}`)
    button?.focus()
  }

  return (
    <div className="admin-metrics-tablist" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className="admin-metrics-tab"
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

type PanelProps = {
  id: string
  idPrefix: string
  active: boolean
  children: ReactNode
}

/** Renders only the active panel so inactive tabs never fetch or lay out. */
export function AnalyticsTabPanel({ id, idPrefix, active, children }: PanelProps) {
  if (!active) return null
  return (
    <section
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      className="admin-metrics-panel"
    >
      {children}
    </section>
  )
}
