'use client'

import { GripVertical } from 'lucide-react'
import type { PrintFrameKey } from '@/lib/products/print-pricing'

export type FrameOption = { key: PrintFrameKey; label: string }

type Props = {
  frames: FrameOption[]
  order: PrintFrameKey[]
  onChange: (order: PrintFrameKey[]) => void
  disabled?: boolean
}

export default function ReorderableFrameList({ frames, order, onChange, disabled = false }: Props) {
  const frameMap = new Map(frames.map((f) => [f.key, f]))
  const orderedKeys = order.filter((k) => frameMap.has(k))
  for (const f of frames) {
    if (!orderedKeys.includes(f.key)) orderedKeys.push(f.key)
  }

  const move = (key: PrintFrameKey, direction: -1 | 1) => {
    const index = orderedKeys.indexOf(key)
    const target = index + direction
    if (index < 0 || target < 0 || target >= orderedKeys.length) return
    const next = [...orderedKeys]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  const toggle = (key: PrintFrameKey) => {
    if (orderedKeys.includes(key)) {
      if (orderedKeys.length <= 1) return
      onChange(orderedKeys.filter((k) => k !== key))
      return
    }
    onChange([...orderedKeys, key])
  }

  return (
    <div className="admin-reorderable-frame-list">
      {orderedKeys.map((key, index) => {
        const frame = frameMap.get(key)
        if (!frame) return null
        return (
          <div key={key} className="admin-reorderable-frame-row">
            <div className="admin-print-size-catalog-item-order" aria-hidden>
              <button
                type="button"
                className="admin-print-size-catalog-order-btn"
                title="Move up"
                disabled={disabled || index === 0}
                onClick={() => move(key, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="admin-print-size-catalog-order-btn"
                title="Move down"
                disabled={disabled || index === orderedKeys.length - 1}
                onClick={() => move(key, 1)}
              >
                ↓
              </button>
              <GripVertical className="admin-print-size-catalog-grip" strokeWidth={1.5} />
            </div>
            <span className="admin-reorderable-frame-label">{frame.label}</span>
            <button
              type="button"
              className="admin-button secondary admin-reorderable-frame-remove"
              disabled={disabled || orderedKeys.length <= 1}
              onClick={() => toggle(key)}
            >
              Remove
            </button>
          </div>
        )
      })}
      <div className="admin-print-size-catalog-pills" style={{ marginTop: 8 }}>
        {frames
          .filter((f) => !orderedKeys.includes(f.key))
          .map((frame) => (
            <button
              key={frame.key}
              type="button"
              className="admin-print-size-catalog-pill"
              disabled={disabled}
              onClick={() => toggle(frame.key)}
            >
              + {frame.label}
            </button>
          ))}
      </div>
    </div>
  )
}
