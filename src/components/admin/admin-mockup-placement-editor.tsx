'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  clampPrintMockupPlacementWithHeight,
  defaultPrintMockupPlacement,
  MOCKUP_WALL_BOUNDS,
  type PrintMockupPlacement,
} from '@/lib/products/print-options-availability'

type AdminMockupPlacementEditorProps = {
  imageUrl: string
  value: PrintMockupPlacement | null
  onChange: (placement: PrintMockupPlacement | null) => void
  disabled?: boolean
}

/**
 * Admin wall preview: drag the print to set storefront mockup position.
 */
export default function AdminMockupPlacementEditor({
  imageUrl,
  value,
  onChange,
  disabled = false,
}: AdminMockupPlacementEditorProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const dragOffsetRef = useRef({ x: 0, y: 0 })
  const localRef = useRef<PrintMockupPlacement>(value ?? defaultPrintMockupPlacement())
  const [aspect, setAspect] = useState(1)
  const [local, setLocal] = useState<PrintMockupPlacement>(
    () => value ?? defaultPrintMockupPlacement()
  )

  useEffect(() => {
    if (value) {
      setLocal(value)
      localRef.current = value
    }
  }, [value])

  const heightPct = local.widthPct * aspect * (16 / 9)
  const clamped = clampPrintMockupPlacementWithHeight(local, heightPct)

  const commit = useCallback(
    (next: PrintMockupPlacement) => {
      const h = next.widthPct * aspect * (16 / 9)
      const sanitized = clampPrintMockupPlacementWithHeight(next, h)
      localRef.current = sanitized
      setLocal(sanitized)
      onChange(sanitized)
    },
    [aspect, onChange]
  )

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !imageUrl) return
    e.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const panelLeftPx = (clamped.leftPct / 100) * rect.width
    const panelTopPx = (clamped.topPct / 100) * rect.height
    dragOffsetRef.current = {
      x: e.clientX - rect.left - panelLeftPx,
      y: e.clientY - rect.top - panelTopPx,
    }
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const leftPct = ((e.clientX - rect.left - dragOffsetRef.current.x) / rect.width) * 100
    const topPct = ((e.clientY - rect.top - dragOffsetRef.current.y) / rect.height) * 100
    const next = clampPrintMockupPlacementWithHeight(
      { ...clamped, leftPct, topPct },
      heightPct
    )
    localRef.current = next
    setLocal(next)
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
    commit(localRef.current)
  }

  if (!imageUrl.trim()) {
    return (
      <div className="admin-mockup-placement">
        <p className="form-help">
          Upload a primary product image above to preview and drag the print on the wall.
        </p>
      </div>
    )
  }

  return (
    <div className="admin-mockup-placement">
      <div className="admin-mockup-placement-header">
        <div>
          <span className="form-label" style={{ display: 'block', marginBottom: 4 }}>
            Wall mockup placement
          </span>
          <p className="form-help" style={{ margin: 0 }}>
            Drag the print on the wall. This position is what shoppers see on the product page.
          </p>
        </div>
        <div className="admin-mockup-placement-actions">
          <label className="admin-mockup-placement-scale">
            <span>Size</span>
            <input
              type="range"
              min={MOCKUP_WALL_BOUNDS.minWidthPct}
              max={MOCKUP_WALL_BOUNDS.maxWidthPct}
              step={0.5}
              value={clamped.widthPct}
              disabled={disabled}
              onChange={(e) => {
                const widthPct = Number(e.target.value)
                const centeredLeft =
                  clamped.leftPct + clamped.widthPct / 2 - widthPct / 2
                commit({ ...clamped, widthPct, leftPct: centeredLeft })
              }}
            />
          </label>
          <button
            type="button"
            className="admin-button secondary"
            disabled={disabled}
            onClick={() => {
              const next = defaultPrintMockupPlacement(clamped.widthPct)
              commit(next)
            }}
          >
            Reset
          </button>
          {value ? (
            <button
              type="button"
              className="admin-button secondary"
              disabled={disabled}
              onClick={() => {
                setLocal(defaultPrintMockupPlacement())
                onChange(null)
              }}
            >
              Use auto
            </button>
          ) : null}
        </div>
      </div>

      <div ref={stageRef} className="admin-mockup-placement-stage">
        <div
          className="admin-mockup-placement-bg"
          style={{ backgroundImage: `url('/images/prints-background.jpg')` }}
          aria-hidden
        />
        <div
          className={`admin-mockup-placement-panel${disabled ? ' is-disabled' : ''}`}
          style={{
            left: `${clamped.leftPct}%`,
            top: `${clamped.topPct}%`,
            width: `${clamped.widthPct}%`,
            aspectRatio: `${1} / ${Math.max(aspect, 0.05)}`,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          role="slider"
          aria-label="Print position on wall"
          aria-valuetext={`left ${clamped.leftPct.toFixed(0)}%, top ${clamped.topPct.toFixed(0)}%`}
          tabIndex={disabled ? -1 : 0}
        >
          <Image
            src={imageUrl}
            alt=""
            width={600}
            height={600}
            className="admin-mockup-placement-art"
            draggable={false}
            onLoadingComplete={(img) => {
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setAspect(img.naturalHeight / img.naturalWidth)
              }
            }}
          />
        </div>
      </div>
      <p className="form-help" style={{ marginTop: 8 }}>
        {value
          ? `Saved position: ${clamped.leftPct.toFixed(1)}% × ${clamped.topPct.toFixed(1)}% (width ${clamped.widthPct.toFixed(1)}%)`
          : 'Using automatic placement until you drag (or adjust size) and save.'}
      </p>
    </div>
  )
}
