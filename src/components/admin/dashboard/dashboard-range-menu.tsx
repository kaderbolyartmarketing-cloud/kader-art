'use client'

import { useCallback, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Check, ChevronDown } from 'lucide-react'
import { DASHBOARD_RANGES, type DashboardRangeDays } from '@/lib/admin/dashboard-shared'
import { useDismissable } from './use-dismissable'

export default function DashboardRangeMenu({
  rangeDays,
  rangeLabel,
}: {
  rangeDays: DashboardRangeDays
  rangeLabel: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismissable(rootRef, triggerRef, open, close)

  return (
    <div className="admin-dash-popover-root" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="admin-dash-range-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <CalendarDays className="admin-dash-icon-16" aria-hidden />
        <span>{rangeLabel}</span>
        <ChevronDown className="admin-dash-icon-16 admin-dash-muted-icon" aria-hidden />
      </button>
      {open ? (
        <div id={menuId} className="admin-dash-popover admin-dash-popover--start">
          {DASHBOARD_RANGES.map((days) => (
            <Link
              key={days}
              href={days === 30 ? '/admin' : `/admin?range=${days}`}
              className="admin-dash-popover-item"
              aria-current={days === rangeDays ? 'true' : undefined}
              onClick={close}
              scroll={false}
            >
              <span>Last {days} days</span>
              {days === rangeDays ? <Check className="admin-dash-icon-16" aria-hidden /> : null}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )
}
