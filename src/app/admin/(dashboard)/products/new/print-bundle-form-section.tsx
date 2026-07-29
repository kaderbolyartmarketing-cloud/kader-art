'use client'

import { useEffect, useState } from 'react'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import {
  ADMIN_PRINT_SLOTS,
  formatPrintSizeLabel,
  printSizeIdsForSlot,
  type CanvasAdminPrintSlot,
  type PaperAdminPrintSlot,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import {
  createPanelId,
  DEFAULT_EDITION_LABELS,
  DEFAULT_PANEL_SECTION_LABEL,
  getEditionLabel,
  normalizePrintBundleFormForSave,
  sortPanels,
  type PrintBundleEditionFormState,
  type PrintBundleFormState,
  type PrintBundlePanel,
  type PrintEditionKey,
} from '@/lib/products/print-bundle'
import type { PrintFrameKey } from '@/lib/products/print-options-availability'
import ReorderableFrameList, { type FrameOption } from '@/app/admin/(dashboard)/products/new/reorderable-frame-list'

const ALL_FRAME_OPTIONS: FrameOption[] = [
  { key: 'fullFrame', label: 'Full Frame' },
  { key: 'scrollFrame', label: 'Scroll Frame' },
  { key: 'noFrame', label: 'Unframed / Unframe' },
]

type Props = {
  value: PrintBundleFormState
  onChange: (next: PrintBundleFormState) => void
  printSizeCatalog: PrintSizeDefinition[]
  defaultPriceUsd: string
  productSlug: string
  disabled?: boolean
  validationMessage?: string
  onUploadError?: (message: string) => void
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
  productSlug,
  disabled = false,
  validationMessage,
  onUploadError,
}: Props) {
  const [activeEdition, setActiveEdition] = useState<PrintEditionKey>('pair')
  const [uploadingPanelId, setUploadingPanelId] = useState<string | null>(null)

  useEffect(() => {
    const singleLabel = value.editionLabels.individual || DEFAULT_EDITION_LABELS.individual
    if (validationMessage?.toLowerCase().includes(singleLabel.toLowerCase())) {
      setActiveEdition('individual')
    }
  }, [validationMessage, value.editionLabels.individual])

  const applyChange = (next: PrintBundleFormState) => {
    onChange(normalizePrintBundleFormForSave(next))
  }

  const handlePanelImageUpload = async (panelId: string, file: File) => {
    if (!productSlug.trim()) {
      onUploadError?.('Set a product slug before uploading an image.')
      return
    }

    setUploadingPanelId(panelId)
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('slug', productSlug.trim())

      const response = await fetch('/api/admin/uploads/product-image', {
        method: 'POST',
        body,
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Image upload failed')
      }

      const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : ''
      if (!imageUrl) {
        throw new Error('Image upload did not return a URL')
      }

      applyChange({
        ...value,
        panels: value.panels.map((p) => (p.id === panelId ? { ...p, imageUrl } : p)),
      })
    } catch (error) {
      onUploadError?.(error instanceof Error ? error.message : 'Image upload failed')
    } finally {
      setUploadingPanelId(null)
    }
  }

  const updatePanel = (panelId: string, patch: Partial<PrintBundlePanel>) => {
    applyChange({
      ...value,
      panels: value.panels.map((p) => (p.id === panelId ? { ...p, ...patch } : p)),
    })
  }

  const addPanel = () => {
    const nextIndex = value.panels.length + 1
    const panel: PrintBundlePanel = {
      id: createPanelId(`panel-${nextIndex}`),
      label: `Panel ${nextIndex}`,
      sortOrder: value.panels.length,
    }
    applyChange({ ...value, panels: [...value.panels, panel] })
  }

  const removePanel = (panelId: string) => {
    if (value.panels.length <= 2) return
    applyChange({
      ...value,
      panels: value.panels.filter((p) => p.id !== panelId).map((p, i) => ({ ...p, sortOrder: i })),
    })
  }

  const movePanel = (panelId: string, direction: -1 | 1) => {
    const ordered = sortPanels(value.panels)
    const index = ordered.findIndex((p) => p.id === panelId)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ordered.length) return
    const reordered = [...ordered]
    const [item] = reordered.splice(index, 1)
    reordered.splice(target, 0, item)
    applyChange({
      ...value,
      panels: reordered.map((p, i) => ({ ...p, sortOrder: i })),
    })
  }

  const updateEdition = (edition: PrintEditionKey, patch: Partial<PrintBundleEditionFormState>) => {
    applyChange({
      ...value,
      [edition]: { ...value[edition], ...patch },
    })
  }

  const setAllowedFrames = (edition: PrintEditionKey, frames: PrintFrameKey[]) => {
    let next: PrintBundleFormState = {
      ...value,
      [edition]: { ...value[edition], allowedFrames: frames },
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
    sizeId: string
  ) => {
    const state = value[edition]
    if (material === 'canvas') {
      const canvasSlot = slot as CanvasAdminPrintSlot
      const current = state.printOptions.canvas[canvasSlot.optionsKey]
      const adding = !current.includes(sizeId)
      const nextList = adding ? [...current, sizeId] : current.filter((s) => s !== sizeId)
      const prevMap = state.printPrices.canvas[canvasSlot.priceKey]
      const nextPriceMap = adding
        ? { ...prevMap, [sizeId]: prevMap[sizeId] || defaultPriceUsd }
        : Object.fromEntries(Object.entries(prevMap).filter(([k]) => k !== sizeId))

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
        mockupDisplaySizes: (() => {
          const frameKey = canvasSlot.optionsKey
          const currentDisplay = state.mockupDisplaySizes.canvas[frameKey]
          if (adding) {
            if (!currentDisplay) {
              return {
                ...state.mockupDisplaySizes,
                canvas: { ...state.mockupDisplaySizes.canvas, [frameKey]: sizeId },
              }
            }
            return state.mockupDisplaySizes
          }
          if (currentDisplay === sizeId) {
            const { [frameKey]: _removed, ...rest } = state.mockupDisplaySizes.canvas
            const nextFrameDisplay = nextList[0]
            return {
              ...state.mockupDisplaySizes,
              canvas: nextFrameDisplay ? { ...rest, [frameKey]: nextFrameDisplay } : rest,
            }
          }
          return state.mockupDisplaySizes
        })(),
      })
      return
    }

    const paperSlot = slot as PaperAdminPrintSlot
    const current = state.printOptions.paper[paperSlot.optionsKey]
    const adding = !current.includes(sizeId)
    const nextList = adding ? [...current, sizeId] : current.filter((s) => s !== sizeId)
    const prevMap = state.printPrices.paper[paperSlot.priceKey]
    const nextPriceMap = adding
      ? { ...prevMap, [sizeId]: prevMap[sizeId] || defaultPriceUsd }
      : Object.fromEntries(Object.entries(prevMap).filter(([k]) => k !== sizeId))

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
      mockupDisplaySizes: (() => {
        const frameKey = paperSlot.optionsKey
        const currentDisplay = state.mockupDisplaySizes.paper[frameKey]
        if (adding) {
          if (!currentDisplay) {
            return {
              ...state.mockupDisplaySizes,
              paper: { ...state.mockupDisplaySizes.paper, [frameKey]: sizeId },
            }
          }
          return state.mockupDisplaySizes
        }
        if (currentDisplay === sizeId) {
          const { [frameKey]: _removed, ...rest } = state.mockupDisplaySizes.paper
          const nextFrameDisplay = nextList[0]
          return {
            ...state.mockupDisplaySizes,
            paper: nextFrameDisplay ? { ...rest, [frameKey]: nextFrameDisplay } : rest,
          }
        }
        return state.mockupDisplaySizes
      })(),
    })
  }

  const setPrice = (
    edition: PrintEditionKey,
    material: 'canvas' | 'paper',
    slot: CanvasAdminPrintSlot | PaperAdminPrintSlot,
    sizeId: string,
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
              [sizeId]: price,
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
            [sizeId]: price,
          },
        },
      },
    })
  }

  const renderEditionPanel = (edition: PrintEditionKey) => {
    const state = value[edition]
    const editionLabel = getEditionLabel(value, edition)

    return (
      <div className="admin-print-bundle-edition-panel">
        <p className="form-help" style={{ marginBottom: 12 }}>
          {edition === 'pair'
            ? `Sizes and prices when customers buy the full set. Choose which frame types the ${editionLabel} edition can use. For each frame, pick which size drives the wall mockup (customer size still sets price).`
            : `Shared sizes and prices for each panel when customers buy a single panel. For each frame, pick which size drives the wall mockup.`}
        </p>

        <div className="admin-print-bundle-allowed-frames">
          <span className="form-label" style={{ marginBottom: 6, display: 'block' }}>
            Allowed frame types (drag order = storefront order)
          </span>
          <ReorderableFrameList
            frames={ALL_FRAME_OPTIONS}
            order={state.allowedFrames}
            onChange={(frames) => setAllowedFrames(edition, frames)}
            disabled={disabled}
          />
        </div>

        <div className="admin-new-product-print-size-grid" style={{ marginTop: 16 }}>
          {(['canvas', 'paper'] as const).map((material) => (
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
                        const slotChoices = printSizeIdsForSlot(
                          printSizeCatalog,
                          material,
                          slot.slot,
                          state.printOptions[material][slot.optionsKey]
                        )
                        if (slotChoices.length === 0) {
                          return (
                            <p className="form-help">
                              No catalog sizes apply to this section. Toggle apply-to pills in the
                              print size catalog above.
                            </p>
                          )
                        }
                        return slotChoices.map((sizeId) => {
                          const checked = state.printOptions[material][slot.optionsKey].includes(sizeId)
                          const sizeLabel =
                            printSizeCatalog.find((s) => s.id === sizeId)?.width
                              ? formatPrintSizeLabel(
                                  printSizeCatalog.find((s) => s.id === sizeId)!
                                )
                              : sizeId
                          const priceMap =
                            material === 'canvas'
                              ? state.printPrices.canvas[(slot as CanvasAdminPrintSlot).priceKey]
                              : state.printPrices.paper[(slot as PaperAdminPrintSlot).priceKey]
                          return (
                            <div key={sizeId} className="admin-new-product-size-row">
                              <label className="admin-new-product-checkbox">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={disabled}
                                  onChange={() => toggleSize(edition, material, slot, sizeId)}
                                />
                                <span>{sizeLabel}</span>
                              </label>
                              {checked ? (
                                <div className="admin-new-product-print-price-field">
                                  <label
                                    className="admin-new-product-print-price-label"
                                    htmlFor={`bundle-${edition}-${material}-${slot.slot}-${sizeId}`}
                                  >
                                    Price
                                  </label>
                                  <input
                                    id={`bundle-${edition}-${material}-${slot.slot}-${sizeId}`}
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="form-input admin-new-product-print-price-input"
                                    value={priceMap[sizeId] ?? ''}
                                    disabled={disabled}
                                    onChange={(e) =>
                                      setPrice(edition, material, slot, sizeId, e.target.value)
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
                    {(() => {
                      const enabledSizes = state.printOptions[material][slot.optionsKey]
                      if (enabledSizes.length === 0) return null
                      const frameKey = slot.optionsKey as PrintFrameKey
                      const selectedDisplay = state.mockupDisplaySizes[material][frameKey] ?? ''
                      return (
                        <div style={{ marginTop: 8 }}>
                          <label
                            className="form-help"
                            style={{ display: 'block', marginBottom: 4 }}
                            htmlFor={`bundle-mockup-${edition}-${material}-${slot.slot}`}
                          >
                            Wall mockup display size
                          </label>
                          <select
                            id={`bundle-mockup-${edition}-${material}-${slot.slot}`}
                            className="form-input"
                            value={selectedDisplay}
                            disabled={disabled}
                            onChange={(e) => {
                              const nextId = e.target.value
                              const nextMaterial = { ...state.mockupDisplaySizes[material] }
                              if (!nextId) {
                                delete nextMaterial[frameKey]
                              } else {
                                nextMaterial[frameKey] = nextId
                              }
                              updateEdition(edition, {
                                mockupDisplaySizes: {
                                  ...state.mockupDisplaySizes,
                                  [material]: nextMaterial,
                                },
                              })
                            }}
                          >
                            <option value="">Largest enabled (default)</option>
                            {enabledSizes.map((sizeId) => {
                              const catalogSize = printSizeCatalog.find((s) => s.id === sizeId)
                              return (
                                <option key={sizeId} value={sizeId}>
                                  {catalogSize ? formatPrintSizeLabel(catalogSize) : sizeId}
                                </option>
                              )
                            })}
                          </select>
                        </div>
                      )
                    })()}
                  </div>
                ))}
              {state.allowedFrames.length === 0 ? (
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

  const setLabel = value.editionLabels.pair || DEFAULT_EDITION_LABELS.pair
  const singleLabel = value.editionLabels.individual || DEFAULT_EDITION_LABELS.individual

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
        <span>Enable set / single bundle</span>
      </label>

      {validationMessage ? (
        <p className="form-error" style={{ marginBottom: 12 }}>
          {validationMessage}
        </p>
      ) : null}

      {value.enabled ? (
        <>
          <p className="form-help" style={{ marginBottom: 12 }}>
            The <strong>Primary Image</strong> above is the full set artwork. Upload one image per
            panel below for {singleLabel} orders. Configure <strong>{setLabel}</strong> and{' '}
            <strong>{singleLabel}</strong> sizes separately.
          </p>

          <div className="admin-print-bundle-labels" style={{ marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Set edition label</label>
              <input
                className="form-input"
                value={value.editionLabels.pair}
                disabled={disabled}
                placeholder={DEFAULT_EDITION_LABELS.pair}
                onChange={(e) =>
                  applyChange({
                    ...value,
                    editionLabels: { ...value.editionLabels, pair: e.target.value },
                  })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Single edition label</label>
              <input
                className="form-input"
                value={value.editionLabels.individual}
                disabled={disabled}
                placeholder={DEFAULT_EDITION_LABELS.individual}
                onChange={(e) =>
                  applyChange({
                    ...value,
                    editionLabels: { ...value.editionLabels, individual: e.target.value },
                  })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Panel section label (storefront)</label>
              <input
                className="form-input"
                value={value.panelSectionLabel}
                disabled={disabled}
                placeholder={DEFAULT_PANEL_SECTION_LABEL}
                onChange={(e) =>
                  applyChange({ ...value, panelSectionLabel: e.target.value })
                }
              />
            </div>
          </div>

          <div className="admin-print-bundle-panels" style={{ marginBottom: 16 }}>
            <div className="admin-print-bundle-panels-header">
              <span className="form-label">Panels</span>
              <button
                type="button"
                className="admin-button secondary"
                disabled={disabled}
                onClick={addPanel}
              >
                <Plus className="w-4 h-4" aria-hidden />
                Add panel
              </button>
            </div>
            {sortPanels(value.panels).map((panel, index, arr) => (
              <div key={panel.id} className="admin-print-bundle-panel-row">
                <div className="admin-print-size-catalog-item-order" aria-hidden>
                  <button
                    type="button"
                    className="admin-print-size-catalog-order-btn"
                    title="Move up"
                    disabled={disabled || index === 0}
                    onClick={() => movePanel(panel.id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-print-size-catalog-order-btn"
                    title="Move down"
                    disabled={disabled || index === arr.length - 1}
                    onClick={() => movePanel(panel.id, 1)}
                  >
                    ↓
                  </button>
                  <GripVertical className="admin-print-size-catalog-grip" strokeWidth={1.5} />
                </div>
                <input
                  className="form-input"
                  value={panel.label}
                  disabled={disabled}
                  placeholder="Panel label"
                  aria-label="Panel label"
                  onChange={(e) => updatePanel(panel.id, { label: e.target.value })}
                />
                <input
                  className="form-input"
                  value={panel.imageUrl ?? ''}
                  disabled={disabled}
                  placeholder="Image URL"
                  aria-label="Panel image URL"
                  onChange={(e) => updatePanel(panel.id, { imageUrl: e.target.value })}
                />
                <input
                  type="file"
                  accept="image/*"
                  className="form-input"
                  disabled={disabled || uploadingPanelId === panel.id}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handlePanelImageUpload(panel.id, file)
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  className="admin-print-size-catalog-icon-btn danger"
                  title="Remove panel"
                  disabled={disabled || value.panels.length <= 2}
                  onClick={() => removePanel(panel.id)}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
                {panel.imageUrl?.trim() ? (
                  <div className="admin-new-product-image-preview admin-print-bundle-panel-preview">
                    <img
                      src={panel.imageUrl.trim()}
                      alt={`${panel.label} preview`}
                      className="admin-new-product-image-preview-img"
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="admin-settings-tablist" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className="admin-settings-tab"
              aria-selected={activeEdition === 'pair'}
              onClick={() => setActiveEdition('pair')}
            >
              {setLabel}
            </button>
            <button
              type="button"
              className="admin-settings-tab"
              aria-selected={activeEdition === 'individual'}
              onClick={() => setActiveEdition('individual')}
            >
              {singleLabel}
            </button>
          </div>
          {renderEditionPanel(activeEdition)}
        </>
      ) : null}
    </div>
  )
}
