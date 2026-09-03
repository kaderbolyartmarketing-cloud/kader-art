'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  clampPrintMockupPlacementWithHeight,
  defaultPrintMockupPlacement,
  mockupPanelHeightPct,
  MOCKUP_WALL_BOUNDS,
  resolvePrintMockupBackgroundUrl,
  type PrintMockupPlacement,
} from '@/lib/products/print-options-availability'

type AdminMockupPlacementEditorProps = {
  imageUrl: string
  value: PrintMockupPlacement | null
  onChange: (placement: PrintMockupPlacement | null) => void
  backgroundUrl?: string | null
  onBackgroundUrlChange?: (url: string | null) => void
  productSlug?: string
  disabled?: boolean
}

/**
 * Admin wall preview: drag the print to set storefront mockup position.
 */
export default function AdminMockupPlacementEditor({
  imageUrl,
  value,
  onChange,
  backgroundUrl = null,
  onBackgroundUrlChange,
  productSlug = '',
  disabled = false,
}: AdminMockupPlacementEditorProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const backgroundInputRef = useRef<HTMLInputElement>(null)
  const draggingRef = useRef(false)
  const dragOffsetRef = useRef({ x: 0, y: 0 })
  const localRef = useRef<PrintMockupPlacement>(value ?? defaultPrintMockupPlacement())
  const [aspect, setAspect] = useState(1)
  const [isUploadingBackground, setIsUploadingBackground] = useState(false)
  const [backgroundError, setBackgroundError] = useState('')
  const [local, setLocal] = useState<PrintMockupPlacement>(
    () => value ?? defaultPrintMockupPlacement()
  )

  const resolvedBackgroundUrl = resolvePrintMockupBackgroundUrl(backgroundUrl)
  const hasCustomBackground = Boolean(backgroundUrl?.trim())

  useEffect(() => {
    if (value) {
      setLocal(value)
      localRef.current = value
    }
  }, [value])

  const heightPct = mockupPanelHeightPct(local.widthPct, aspect)
  const clamped = clampPrintMockupPlacementWithHeight(local, heightPct)

  const commit = useCallback(
    (next: PrintMockupPlacement) => {
      const h = mockupPanelHeightPct(next.widthPct, aspect)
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

  const handleBackgroundUpload = async (file: File) => {
    if (!onBackgroundUrlChange) return
    if (!productSlug.trim()) {
      setBackgroundError('Set a product slug before uploading a background.')
      return
    }

    setBackgroundError('')
    setIsUploadingBackground(true)
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('slug', productSlug)

      const response = await fetch('/api/admin/uploads/product-image', {
        method: 'POST',
        body,
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Background upload failed')
      }

      onBackgroundUrlChange(data.imageUrl || null)
    } catch (uploadError) {
      setBackgroundError(
        uploadError instanceof Error ? uploadError.message : 'Background upload failed'
      )
    } finally {
      setIsUploadingBackground(false)
      if (backgroundInputRef.current) {
        backgroundInputRef.current.value = ''
      }
    }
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
            Drag the print on the wall. Preview matches the product gallery proportions; this
            position is what shoppers see on the product page.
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

      {onBackgroundUrlChange ? (
        <div className="admin-mockup-placement-background">
          <div className="admin-mockup-placement-background-copy">
            <span className="form-label">Wall background</span>
            <p className="form-help" style={{ margin: 0 }}>
              {hasCustomBackground
                ? 'Using a custom room photo for this product.'
                : 'Using the default room photo. Upload your own to replace it.'}
            </p>
          </div>
          <div className="admin-mockup-placement-background-actions">
            <input
              ref={backgroundInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              disabled={disabled || isUploadingBackground}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleBackgroundUpload(file)
              }}
            />
            <button
              type="button"
              className="admin-button secondary"
              disabled={disabled || isUploadingBackground}
              onClick={() => backgroundInputRef.current?.click()}
            >
              {isUploadingBackground ? 'Uploading…' : 'Upload background'}
            </button>
            {hasCustomBackground ? (
              <button
                type="button"
                className="admin-button secondary"
                disabled={disabled || isUploadingBackground}
                onClick={() => {
                  setBackgroundError('')
                  onBackgroundUrlChange(null)
                }}
              >
                Use default
              </button>
            ) : null}
          </div>
          {backgroundError ? (
            <p className="admin-mockup-placement-background-error">{backgroundError}</p>
          ) : null}
        </div>
      ) : null}

      <div ref={stageRef} className="admin-mockup-placement-stage">
        <div
          className="admin-mockup-placement-bg"
          style={{ backgroundImage: `url('${resolvedBackgroundUrl}')` }}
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
