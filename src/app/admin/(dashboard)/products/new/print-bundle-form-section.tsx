'use client'

import { useEffect, useState } from 'react'
import {
  ADMIN_PRINT_SLOTS,
  printSizeLabelsForSlot,
  type CanvasAdminPrintSlot,
  type PaperAdminPrintSlot,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import {
  getFramesForMaterial,
  normalizePrintBundleFormForSave,
  type PrintBundleEditionFormState,
  type PrintBundleFormState,
  type PrintEditionKey,
} from '@/lib/products/print-bundle'
import type { PrintFrameKey } from '@/lib/products/print-pricing'

const FRAME_ALLOW_OPTIONS: { key: PrintFrameKey; label: string }[] = [
  { key: 'fullFrame', label: 'Full Frame' },
  { key: 'scrollFrame', label: 'Scroll Frame' },
  { key: 'noFrame', label: 'Unframed / Unframe' },
]

type Props = {
  value: PrintBundleFormState
  onChange: (next: PrintBundleFormState) => void
  printSizeCatalog: PrintSizeDefinition[]
  defaultPriceUsd: string
  disabled?: boolean
  validationMessage?: string
}

function uniqueSizes(values: string[]) {
  return Array.from(new Set(values.map((v) => String(v || '').trim()).filter(Boolean)))
}

function slotAllowedForEdition(slot: 'fullFrame' | 'scrollFrame' | 'unframe', allowed: PrintFrameKey[]) {
  const frameKey: PrintFrameKey = slot === 'unframe' ? 'noFrame' : slot
  return allowed.includes(frameKey)
}

export default function PrintBundleFormSection({
  value,
  onChange,
  printSizeCatalog,
  defaultPriceUsd,
  disabled = false,
  validationMessage,
}: Props) {
  const [activeEdition, setActiveEdition] = useState<PrintEditionKey>('pair')

  useEffect(() => {
    if (validationMessage?.toLowerCase().includes('individual')) {
      setActiveEdition('individual')
    }
  }, [validationMessage])

  const applyChange = (next: PrintBundleFormState) => {
    onChange(normalizePrintBundleFormForSave(next))
  }

  const updateEdition = (edition: PrintEditionKey, patch: Partial<PrintBundleEditionFormState>) => {
    const next: PrintBundleFormState = {
      ...value,
      [edition]: { ...value[edition], ...patch },
    }
    applyChange(next)
  }

  const toggleAllowedFrame = (edition: PrintEditionKey, frame: PrintFrameKey) => {
    const current = value[edition].allowedFrames
    const nextFrames = current.includes(frame)
      ? current.filter((f) => f !== frame)
      : [...current, frame]
    let next: PrintBundleFormState = {
      ...value,
      [edition]: { ...value[edition], allowedFrames: nextFrames },
    }
    if (edition === 'pair') {
      next = normalizePrintBundleFormForSave(next)
    }
    applyChange(next)
  }

  const toggleSize = (
    edition: PrintEditionKey,
    material: 'canvas' | 'paper',
    slot: CanvasAdminPrintSlot | PaperAdminPrintSlot,
    size: string
  ) => {
    const state = value[edition]
    if (material === 'canvas') {
      const canvasSlot = slot as CanvasAdminPrintSlot
      const current = state.printOptions.canvas[canvasSlot.optionsKey]
      const adding = !current.includes(size)
      const nextList = adding ? [...current, size] : current.filter((s) => s !== size)
      const prevMap = state.printPrices.canvas[canvasSlot.priceKey]
      const nextPriceMap = adding
        ? { ...prevMap, [size]: prevMap[size] || defaultPriceUsd }
        : Object.fromEntries(Object.entries(prevMap).filter(([k]) => k !== size))

      updateEdition(edition, {
        printOptions: {
          ...state.printOptions,
          canvas: {
            ...state.printOptions.canvas,
            [canvasSlot.optionsKey]: uniqueSizes(nextList),
          },
        },
        printPrices: {
          ...state.printPrices,
          canvas: {
            ...state.printPrices.canvas,
            [canvasSlot.priceKey]: nextPriceMap,
          },
        },
      })
      return
    }

    const paperSlot = slot as PaperAdminPrintSlot
    const current = state.printOptions.paper[paperSlot.optionsKey]
    const adding = !current.includes(size)
    const nextList = adding ? [...current, size] : current.filter((s) => s !== size)
    const prevMap = state.printPrices.paper[paperSlot.priceKey]
    const nextPriceMap = adding
      ? { ...prevMap, [size]: prevMap[size] || defaultPriceUsd }
      : Object.fromEntries(Object.entries(prevMap).filter(([k]) => k !== size))

    updateEdition(edition, {
      printOptions: {
        ...state.printOptions,
        paper: {
          ...state.printOptions.paper,
          [paperSlot.optionsKey]: uniqueSizes(nextList),
        },
      },
      printPrices: {
        ...state.printPrices,
        paper: {
          ...state.printPrices.paper,
          [paperSlot.priceKey]: nextPriceMap,
        },
      },
    })
  }

  const setPrice = (
    edition: PrintEditionKey,
    material: 'canvas' | 'paper',
    slot: CanvasAdminPrintSlot | PaperAdminPrintSlot,
    size: string,
    price: string
  ) => {
    const state = value[edition]
    if (material === 'canvas') {
      const canvasSlot = slot as CanvasAdminPrintSlot
      updateEdition(edition, {
        printPrices: {
          ...state.printPrices,
          canvas: {
            ...state.printPrices.canvas,
            [canvasSlot.priceKey]: {
              ...state.printPrices.canvas[canvasSlot.priceKey],
              [size]: price,
            },
          },
        },
      })
      return
    }
    const paperSlot = slot as PaperAdminPrintSlot
    updateEdition(edition, {
      printPrices: {
        ...state.printPrices,
        paper: {
          ...state.printPrices.paper,
          [paperSlot.priceKey]: {
            ...state.printPrices.paper[paperSlot.priceKey],
            [size]: price,
          },
        },
      },
    })
  }

  const renderEditionPanel = (edition: PrintEditionKey) => {
    const state = value[edition]
    const editionLabel = edition === 'pair' ? 'Pair' : 'Individual (Homme & Femme)'

    return (
      <div className="admin-print-bundle-edition-panel">
        <p className="form-help" style={{ marginBottom: 12 }}>
          {edition === 'pair'
            ? 'Sizes and prices when customers buy the pair. Choose which frame types Pair can use.'
            : 'Shared sizes and prices for Homme or Femme individual prints.'}
        </p>

        <div className="admin-print-bundle-allowed-frames">
          <span className="form-label" style={{ marginBottom: 6, display: 'block' }}>
            Allowed frame types
          </span>
          <div className="admin-print-size-catalog-pills">
            {FRAME_ALLOW_OPTIONS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`admin-print-size-catalog-pill${state.allowedFrames.includes(key) ? ' active' : ''}`}
                disabled={disabled}
                onClick={() => toggleAllowedFrame(edition, key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-new-product-print-size-grid" style={{ marginTop: 16 }}>
          {(['canvas', 'paper'] as const)
            .filter(
              (material) =>
                material === 'canvas' ||
                getFramesForMaterial(material).some((f) => state.allowedFrames.includes(f))
            )
            .map((material) => (
            <div key={material} className="admin-new-product-print-size-card">
              <h4 className="admin-new-product-print-size-title">
                {material === 'canvas' ? 'Canvas' : 'Paper'}
              </h4>
              {ADMIN_PRINT_SLOTS[material]
                .filter((slot) => slotAllowedForEdition(slot.slot, state.allowedFrames))
                .map((slot) => (
                  <div key={`${edition}-${material}-${slot.slot}`} style={{ marginBottom: 10 }}>
                    <p className="form-help" style={{ marginBottom: 6 }}>
                      {slot.label}
                    </p>
                    <div className="admin-new-product-size-checkbox-list">
                      {(() => {
                        const slotChoices = printSizeLabelsForSlot(
                          printSizeCatalog,
                          material,
                          slot.slot,
                          state.printOptions[material][slot.optionsKey]
                        )
                        if (slotChoices.length === 0) {
                          return (
                            <p className="form-help">
                              No catalog sizes apply to this section. Toggle apply-to pills for this
                              frame type in the print size catalog above.
                            </p>
                          )
                        }
                        return slotChoices.map((size) => {
                          const checked = state.printOptions[material][slot.optionsKey].includes(size)
                          const priceMap =
                            material === 'canvas'
                              ? state.printPrices.canvas[(slot as CanvasAdminPrintSlot).priceKey]
                              : state.printPrices.paper[(slot as PaperAdminPrintSlot).priceKey]
                          return (
                            <div key={size} className="admin-new-product-size-row">
                              <label className="admin-new-product-checkbox">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={disabled}
                                  onChange={() => toggleSize(edition, material, slot, size)}
                                />
                                <span>{size}</span>
                              </label>
                              {checked ? (
                                <div className="admin-new-product-print-price-field">
                                  <label
                                    className="admin-new-product-print-price-label"
                                    htmlFor={`bundle-${edition}-${material}-${slot.slot}-${size}`}
                                  >
                                    Price
                                  </label>
                                  <input
                                    id={`bundle-${edition}-${material}-${slot.slot}-${size}`}
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="form-input admin-new-product-print-price-input"
                                    value={priceMap[size] ?? ''}
                                    disabled={disabled}
                                    onChange={(e) =>
                                      setPrice(edition, material, slot, size, e.target.value)
                                    }
                                    placeholder="0.00"
                                  />
                                </div>
                              ) : null}
                            </div>
                          )
                        })
                      })()}
                    </div>
                  </div>
                ))}
              {getFramesForMaterial(material).every(
                (f) => !state.allowedFrames.includes(f)
              ) ? (
                <p className="form-help">No frame types enabled for {material}.</p>
              ) : null}
            </div>
          ))}
        </div>

        <p className="form-help" style={{ marginTop: 8 }}>
          Configuring <strong>{editionLabel}</strong> sizes for this product.
        </p>
      </div>
    )
  }

  return (
    <div className="admin-print-bundle-section">
      <label className="admin-new-product-checkbox" style={{ marginBottom: 12 }}>
        <input
          type="checkbox"
          checked={value.enabled}
          disabled={disabled}
          onChange={(e) => {
            const enabled = e.target.checked
            const next: PrintBundleFormState = enabled
              ? {
                  ...value,
                  enabled: true,
                  pair: {
                    ...value.pair,
                    allowedFrames:
                      value.pair.allowedFrames.length > 0
                        ? value.pair.allowedFrames
                        : ['fullFrame'],
                  },
                }
              : { ...value, enabled: false }
            applyChange(next)
          }}
        />
        <span>Enable Pair / Individual bundle (Homme &amp; Femme)</span>
      </label>

      {validationMessage ? (
        <p className="form-error" style={{ marginBottom: 12 }}>
          {validationMessage}
        </p>
      ) : null}

      {value.enabled ? (
        <>
          <p className="form-help" style={{ marginBottom: 12 }}>
            Configure <strong>Pair</strong> and <strong>Individual</strong> separately. Individual
            sizes/prices are shared for Homme and Femme. Allowed frame types on Pair copy to
            Individual until you customize the Individual tab.
          </p>
          <div className="admin-settings-tablist" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className="admin-settings-tab"
              aria-selected={activeEdition === 'pair'}
              onClick={() => setActiveEdition('pair')}
            >
              Pair
            </button>
            <button
              type="button"
              className="admin-settings-tab"
              aria-selected={activeEdition === 'individual'}
              onClick={() => setActiveEdition('individual')}
            >
              Individual
            </button>
          </div>
          {renderEditionPanel(activeEdition)}
        </>
      ) : null}
    </div>
  )
}
