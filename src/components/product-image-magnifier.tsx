'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { X } from 'lucide-react'

type ProductImageMagnifierProps = {
  src: string
  alt: string
  /** Magnification factor inside the lens */
  zoom?: number
  /** Lens diameter in px */
  lensSize?: number
  className?: string
}

/**
 * Full-bleed print viewer with a circular hover lens for inspecting detail (desktop).
 * On mobile/touch, the image fills the stage and tap opens a fullscreen viewer.
 */
export default function ProductImageMagnifier({
  src,
  alt,
  zoom = 2.75,
  lensSize = 190,
  className = '',
}: ProductImageMagnifierProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const imageWrapRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [portalReady, setPortalReady] = useState(false)
  const [lens, setLens] = useState({
    x: 0,
    y: 0,
    bgX: 50,
    bgY: 50,
    visible: false,
  })

  const updateLens = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current
    const imageWrap = imageWrapRef.current
    if (!stage || !imageWrap) return

    const stageRect = stage.getBoundingClientRect()
    const wrapRect = imageWrap.getBoundingClientRect()
    const imgEl = imageWrap.querySelector('img')
    const naturalW = imgEl?.naturalWidth ?? 0
    const naturalH = imgEl?.naturalHeight ?? 0
    if (wrapRect.width <= 0 || wrapRect.height <= 0 || naturalW <= 0 || naturalH <= 0) return

    const containerAspect = wrapRect.width / wrapRect.height
    const imageAspect = naturalW / naturalH
    let renderW: number
    let renderH: number
    let offsetX: number
    let offsetY: number
    if (imageAspect > containerAspect) {
      renderW = wrapRect.width
      renderH = wrapRect.width / imageAspect
      offsetX = 0
      offsetY = (wrapRect.height - renderH) / 2
    } else {
      renderH = wrapRect.height
      renderW = wrapRect.height * imageAspect
      offsetX = (wrapRect.width - renderW) / 2
      offsetY = 0
    }

    const imgLeft = wrapRect.left + offsetX
    const imgTop = wrapRect.top + offsetY
    const overImage =
      clientX >= imgLeft &&
      clientX <= imgLeft + renderW &&
      clientY >= imgTop &&
      clientY <= imgTop + renderH

    if (!overImage) {
      setLens((prev) => ({ ...prev, visible: false }))
      return
    }

    const x = clientX - stageRect.left
    const y = clientY - stageRect.top
    const bgX = ((clientX - imgLeft) / renderW) * 100
    const bgY = ((clientY - imgTop) / renderH) * 100
    setLens({ x, y, bgX, bgY, visible: true })
  }, [])

  useEffect(() => {
    setPortalReady(true)
  }, [])

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [fullscreen])

  return (
    <>
      <div
        ref={stageRef}
        className={`product-print-magnifier ${className}`.trim()}
        role="button"
        tabIndex={0}
        aria-label={`${alt}. Open fullscreen view`}
        onClick={() => setFullscreen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setFullscreen(true)
          }
        }}
        onMouseEnter={() => setActive(true)}
        onMouseLeave={() => {
          setActive(false)
          setLens((prev) => ({ ...prev, visible: false }))
        }}
        onMouseMove={(e) => updateLens(e.clientX, e.clientY)}
      >
        <div ref={imageWrapRef} className="product-print-magnifier-frame">
          <Image
            src={src}
            alt={alt}
            fill
            className="product-print-magnifier-image"
            sizes="(max-width: 1023px) 100vw, 66vw"
            priority
          />
        </div>

        {active && lens.visible ? (
          <div
            className="product-print-magnifier-lens"
            style={{
              width: lensSize,
              height: lensSize,
              left: lens.x,
              top: lens.y,
              backgroundImage: `url("${src}")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: `${lens.bgX}% ${lens.bgY}%`,
              backgroundSize: `${zoom * 100}%`,
            }}
            aria-hidden
          />
        ) : null}

        <span className="product-print-magnifier-hint product-print-magnifier-hint-desktop" aria-hidden>
          Hover to magnify
        </span>
        <span className="product-print-magnifier-hint product-print-magnifier-hint-mobile" aria-hidden>
          Tap for fullscreen
        </span>
      </div>

      {fullscreen && portalReady
        ? createPortal(
            <div
              className="product-print-fullscreen"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
              onClick={() => setFullscreen(false)}
            >
              <button
                type="button"
                className="product-print-fullscreen-close"
                aria-label="Close fullscreen"
                onClick={(e) => {
                  e.stopPropagation()
                  setFullscreen(false)
                }}
              >
                <X size={24} strokeWidth={1.75} aria-hidden />
              </button>
              <div
                className="product-print-fullscreen-frame"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={src}
                  alt={alt}
                  fill
                  className="product-print-fullscreen-image"
                  sizes="100vw"
                  priority
                />
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
