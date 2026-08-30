'use client'

import { useState } from 'react'
import { ChevronDown, Plus, X } from 'lucide-react'
import { formatPrintSizeLabel, type PrintSizeDefinition } from '@/lib/products/print-sizes'
import {
  MOCKUP_DISPLAY_IMAGE_ASPECT,
  MOCKUP_DISPLAY_LARGEST,
} from '@/lib/products/print-options-availability'

export type MockupDisplayOption = { value: string; label: string }

/** Mockup aspect choices: natural image ratio, largest enabled size, or a locked size. */
export function buildMockupDisplayOptions(
  enabledSizes: string[],
  catalog: PrintSizeDefinition[]
): MockupDisplayOption[] {
  return [
    { value: MOCKUP_DISPLAY_IMAGE_ASPECT, label: 'Image aspect ratio (recommended)' },
    { value: MOCKUP_DISPLAY_LARGEST, label: 'Largest enabled size' },
    ...enabledSizes.map((sizeId) => {
      const size = catalog.find((s) => s.id === sizeId)
      return {
        value: sizeId,
        label: `Locked to ${size ? formatPrintSizeLabel(size) : sizeId}`,
      }
    }),
  ]
}

type Props = {
  /** Frame slot name, e.g. "Full Frame" */
  title: string
  /** Unique prefix for input ids */
  idPrefix: string
  /** Catalog size ids that apply to this material + slot */
  sizeChoices: string[]
  /** Currently enabled size ids (may contain legacy label keys) */
  selectedIds: string[]
  priceMap: Record<string, string>
  catalog: PrintSizeDefinition[]
  emptyHint: string
  mockupDisplayValue: string
  mockupDisplayOptions: MockupDisplayOption[]
  disabled?: boolean
  onToggleSize: (sizeId: string) => void
  onPriceChange: (sizeId: string, value: string) => void
  onMockupDisplayChange: (value: string) => void
}

/**
 * One frame type (Full Frame / Scroll Frame / Unframed) for a material.
 * Selected sizes surface with their price; the rest stay as compact add-chips.
 */
export default function PrintFrameSlotEditor({
  title,
  idPrefix,
  sizeChoices,
  selectedIds,
  priceMap,
  catalog,
  emptyHint,
  mockupDisplayValue,
  mockupDisplayOptions,
  disabled = false,
  onToggleSize,
  onPriceChange,
  onMockupDisplayChange,
}: Props) {
  const labelFor = (sizeId: string) => {
    const size = catalog.find((s) => s.id === sizeId)
    return size && size.width > 0 && size.height > 0 ? formatPrintSizeLabel(size) : sizeId
  }

  const isSelected = (sizeId: string) =>
    selectedIds.some((key) => key === sizeId || key === labelFor(sizeId))

  const priceFor = (sizeId: string) =>
    priceMap[sizeId] ?? priceMap[labelFor(sizeId)] ?? ''

  const selected = sizeChoices.filter(isSelected)
  const available = sizeChoices.filter((sizeId) => !isSelected(sizeId))
  const missingPrices = selected.filter((sizeId) => {
    const raw = priceFor(sizeId).trim()
    return raw === '' || Number(raw) <= 0
  }).length

  // Follow the data (configured frames start open) until the admin toggles it themselves.
  const [openOverride, setOpenOverride] = useState<boolean | null>(null)
  const open = openOverride ?? selected.length > 0

  return (
    <div className={`admin-frame-slot${selected.length > 0 ? ' is-configured' : ''}`}>
      <button
        type="button"
        className="admin-frame-slot-header"
        onClick={() => setOpenOverride(!open)}
        aria-expanded={open}
      >
        <ChevronDown
          className={`admin-frame-slot-chevron${open ? ' open' : ''}`}
          size={16}
          aria-hidden
        />
        <span className="admin-frame-slot-title">{title}</span>
        <span className="admin-frame-slot-badges">
          {selected.length === 0 ? (
            <span className="admin-frame-slot-badge is-muted">Not offered</span>
          ) : (
            <span className="admin-frame-slot-badge is-active">
              {selected.length} size{selected.length === 1 ? '' : 's'}
            </span>
          )}
          {missingPrices > 0 ? (
            <span className="admin-frame-slot-badge is-warn">
              {missingPrices} need{missingPrices === 1 ? 's' : ''} price
            </span>
          ) : null}
        </span>
      </button>

      {open ? (
        <div className="admin-frame-slot-body">
          {sizeChoices.length === 0 ? (
            <p className="form-help admin-frame-slot-empty">{emptyHint}</p>
          ) : (
            <>
              {selected.length > 0 ? (
                <div className="admin-frame-slot-group">
                  <span className="admin-frame-slot-subhead">Offered sizes &amp; prices</span>
                  <div className="admin-frame-slot-selected-list">
                    {selected.map((sizeId) => (
                      <div key={sizeId} className="admin-frame-slot-selected-row">
                        <span className="admin-frame-slot-selected-label">
                          {labelFor(sizeId)}
                        </span>
                        <div className="admin-frame-slot-price">
                          <span className="admin-frame-slot-price-prefix" aria-hidden>
                            $
                          </span>
                          <input
                            id={`${idPrefix}-${sizeId}`}
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-input admin-frame-slot-price-input"
                            value={priceFor(sizeId)}
                            disabled={disabled}
                            aria-label={`Price for ${labelFor(sizeId)}`}
                            placeholder="0.00"
                            onChange={(e) => onPriceChange(sizeId, e.target.value)}
                          />
                        </div>
                        <button
                          type="button"
                          className="admin-frame-slot-remove"
                          title={`Remove ${labelFor(sizeId)}`}
                          aria-label={`Remove ${labelFor(sizeId)}`}
                          disabled={disabled}
                          onClick={() => onToggleSize(sizeId)}
                        >
                          <X size={14} aria-hidden />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="form-help admin-frame-slot-empty">
                  No sizes offered yet. Pick from the catalog sizes below.
                </p>
              )}

              {available.length > 0 ? (
                <div className="admin-frame-slot-group">
                  <span className="admin-frame-slot-subhead">
                    Add a size <span className="admin-frame-slot-count">({available.length})</span>
                  </span>
                  <div className="admin-frame-slot-chip-grid">
                    {available.map((sizeId) => (
                      <button
                        key={sizeId}
                        type="button"
                        className="admin-frame-slot-chip"
                        disabled={disabled}
                        onClick={() => onToggleSize(sizeId)}
                      >
                        <Plus size={12} aria-hidden />
                        {labelFor(sizeId)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {selected.length > 0 ? (
                <div className="admin-frame-slot-mockup">
                  <label
                    className="admin-frame-slot-subhead"
                    htmlFor={`${idPrefix}-mockup-display`}
                  >
                    Wall mockup display size
                  </label>
                  <select
                    id={`${idPrefix}-mockup-display`}
                    className="form-input"
                    value={mockupDisplayValue}
                    disabled={disabled}
                    onChange={(e) => onMockupDisplayChange(e.target.value)}
                  >
                    {mockupDisplayOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="form-help admin-frame-slot-hint">
                    Controls the shape of the print on the room preview. Shopper size choice only
                    changes price.
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
