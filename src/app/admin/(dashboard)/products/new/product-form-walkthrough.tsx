'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { HelpCircle, X } from 'lucide-react'

export type GuidedWalkthroughStep = {
  id: string
  title: string
  body: string
  targetId?: string
}

const SPOTLIGHT_PAD = 10

function buildSteps(isPrint: boolean): GuidedWalkthroughStep[] {
  const steps: GuidedWalkthroughStep[] = [
    {
      id: 'welcome',
      title: 'Product form walkthrough',
      body: 'This guide walks through each section of the product form. Use Next to continue, Back to revisit a step, or Skip tour to close.',
    },
    {
      id: 'details',
      title: 'Product Details',
      targetId: 'tour-section-details',
      body: 'Add the title, slug, description, status, and artwork metadata. The slug becomes the storefront URL (for example, golden-horizon).',
    },
    {
      id: 'print-toggle',
      title: 'Print products',
      targetId: 'tour-print-toggle',
      body: 'Enable “This item is a print product” when customers choose material, frame type, and size at checkout. Leave it off for originals and other single-price works.',
    },
    {
      id: 'variant',
      title: 'Variant, Pricing & Inventory',
      targetId: 'tour-section-variant',
      body: 'Set the SKU (use Generate SKU for a quick code), optional variant options, price, and inventory. For prints, base price is optional when each size has its own price below.',
    },
  ]

  if (isPrint) {
    steps.push({
      id: 'print-options',
      title: 'Print sizes & prices',
      targetId: 'print-options',
      body: 'Manage the global size catalog, then enable sizes per material and frame. Set a USD price for every checked size. Save the catalog after editing labels or apply-to rules.',
    })
  }

  steps.push(
    {
      id: 'categories',
      title: 'Categories',
      targetId: 'product-categories',
      body: 'Select at least one category so the product appears in the correct storefront collection and URL path (for example, Prints › Animal Migrations).',
    },
    {
      id: 'image',
      title: 'Primary image',
      targetId: 'tour-section-image',
      body: 'Paste an image URL or upload a file for the gallery and product page. Alt text improves accessibility and SEO.',
    },
    {
      id: 'submit',
      title: 'Save your product',
      body: isPrint
        ? 'Review print sizes and categories, then click Create Product or Save changes. Cancel returns to the product list without saving.'
        : 'Review pricing and categories, then click Create Product or Save changes. Cancel returns to the product list without saving.',
    }
  )

  return steps
}

type SpotlightRect = {
  top: number
  left: number
  width: number
  height: number
}

type TooltipPos = {
  top: number
  left: number
}

function measureSpotlight(targetId?: string): SpotlightRect | null {
  if (!targetId) return null
  const el = document.getElementById(targetId)
  if (!el) return null
  const rect = el.getBoundingClientRect()
  return {
    top: rect.top - SPOTLIGHT_PAD,
    left: rect.left - SPOTLIGHT_PAD,
    width: rect.width + SPOTLIGHT_PAD * 2,
    height: rect.height + SPOTLIGHT_PAD * 2,
  }
}

function measureTooltip(spotlight: SpotlightRect | null): TooltipPos {
  const cardWidth = Math.min(380, window.innerWidth - 32)
  const cardHeight = 220
  const margin = 16

  if (!spotlight) {
    return {
      top: Math.max(margin, (window.innerHeight - cardHeight) / 2),
      left: Math.max(margin, (window.innerWidth - cardWidth) / 2),
    }
  }

  let top = spotlight.top + spotlight.height + margin
  if (top + cardHeight > window.innerHeight - margin) {
    top = Math.max(margin, spotlight.top - cardHeight - margin)
  }

  let left = spotlight.left
  if (left + cardWidth > window.innerWidth - margin) {
    left = window.innerWidth - cardWidth - margin
  }
  left = Math.max(margin, left)

  return { top, left }
}

type WalkthroughProps = {
  isPrint: boolean
  onClose: () => void
}

export function ProductFormWalkthrough({ isPrint, onClose }: WalkthroughProps) {
  const steps = useMemo(() => buildSteps(isPrint), [isPrint])
  const [stepIndex, setStepIndex] = useState(0)
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null)
  const [tooltip, setTooltip] = useState<TooltipPos>({ top: 0, left: 0 })

  const step = steps[stepIndex]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === steps.length - 1

  const syncLayout = useCallback(() => {
    const current = steps[stepIndex]
    if (current?.targetId) {
      const el = document.getElementById(current.targetId)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      window.setTimeout(() => {
        const nextSpotlight = measureSpotlight(current.targetId)
        setSpotlight(nextSpotlight)
        setTooltip(measureTooltip(nextSpotlight))
      }, 280)
      return
    }
    setSpotlight(null)
    setTooltip(measureTooltip(null))
  }, [stepIndex, steps])

  const goNext = useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      onClose()
      return
    }
    setStepIndex((i) => Math.min(i + 1, steps.length - 1))
  }, [onClose, stepIndex, steps.length])

  const goBack = useCallback(() => {
    setStepIndex((i) => Math.max(i - 1, 0))
  }, [])

  useEffect(() => {
    syncLayout()
    const onResize = () => syncLayout()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [syncLayout])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      }
      if (event.key === 'ArrowLeft' && !isFirst) {
        event.preventDefault()
        goBack()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goBack, goNext, isFirst, onClose])

  if (!step) return null

  return (
    <div className="admin-guided-walkthrough" role="dialog" aria-modal="true" aria-labelledby="admin-guided-walkthrough-title">
      <button type="button" className="admin-guided-walkthrough-backdrop" aria-label="Close walkthrough" onClick={onClose} />

      {spotlight ? (
        <div
          className="admin-guided-walkthrough-spotlight"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
          }}
        />
      ) : null}

      <div
        className="admin-guided-walkthrough-card"
        style={{ top: tooltip.top, left: tooltip.left }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-guided-walkthrough-card-head">
          <p className="admin-guided-walkthrough-step-count">
            Step {stepIndex + 1} of {steps.length}
          </p>
          <button type="button" className="admin-guided-walkthrough-close" onClick={onClose} aria-label="Close walkthrough">
            <X size={16} aria-hidden />
          </button>
        </div>
        <h3 id="admin-guided-walkthrough-title" className="admin-guided-walkthrough-title">
          {step.title}
        </h3>
        <p className="admin-guided-walkthrough-body">{step.body}</p>
        <div className="admin-guided-walkthrough-actions">
          <button type="button" className="admin-guided-walkthrough-link" onClick={onClose}>
            Skip tour
          </button>
          <div className="admin-guided-walkthrough-nav">
            <button
              type="button"
              className="admin-button secondary"
              disabled={isFirst}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                goBack()
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="admin-button primary"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                goNext()
              }}
            >
              {isLast ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

type HelpButtonProps = {
  onClick: () => void
  disabled?: boolean
}

export function ProductFormHelpButton({ onClick, disabled = false }: HelpButtonProps) {
  return (
    <button
      type="button"
      className="admin-button secondary admin-form-help-btn"
      onClick={onClick}
      disabled={disabled}
      aria-label="Start product form walkthrough"
      title="Guided walkthrough"
    >
      <HelpCircle size={16} aria-hidden />
      <span>Help</span>
    </button>
  )
}
