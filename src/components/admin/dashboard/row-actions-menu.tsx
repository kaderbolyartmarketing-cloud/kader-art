'use client'

import { useCallback, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { MoreHorizontal, MoreVertical } from 'lucide-react'
import { useDismissable } from './use-dismissable'

export type RowAction =
  | { label: string; href: string; external?: boolean; onSelect?: never; tone?: never }
  | { label: string; onSelect: () => void; tone?: 'danger'; href?: never; external?: never; disabled?: boolean }

export default function RowActionsMenu({
  label,
  actions,
  orientation = 'horizontal',
}: {
  /** Accessible name for the trigger, e.g. "Actions for Bronze Necklace #26". */
  label: string
  actions: RowAction[]
  orientation?: 'horizontal' | 'vertical'
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismissable(rootRef, triggerRef, open, close)
  const Icon = orientation === 'vertical' ? MoreVertical : MoreHorizontal

  return (
    <div className="admin-dash-popover-root" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="admin-dash-row-trigger"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon className="admin-dash-icon-16" aria-hidden />
      </button>
      {open ? (
        <div id={menuId} className="admin-dash-popover admin-dash-popover--end">
          {actions.map((action) => {
            if (action.onSelect) {
              return (
                <button
                  key={action.label}
                  type="button"
                  className={`admin-dash-popover-item${action.tone === 'danger' ? ' is-danger' : ''}`}
                  disabled={action.disabled}
                  onClick={() => {
                    close()
                    action.onSelect()
                  }}
                >
                  {action.label}
                </button>
              )
            }
            return action.external ? (
              <a
                key={action.href}
                href={action.href}
                target="_blank"
                rel="noreferrer"
                className="admin-dash-popover-item"
                onClick={close}
              >
                {action.label}
              </a>
            ) : (
              <Link key={action.href} href={action.href} className="admin-dash-popover-item" onClick={close}>
                {action.label}
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
