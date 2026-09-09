'use client'

import { useState } from 'react'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import {
  createOriginalPanelId,
  DEFAULT_ORIGINAL_EDITION_LABELS,
  DEFAULT_ORIGINAL_PANEL_SECTION_LABEL,
  normalizeOriginalBundleFormForSave,
  sortOriginalPanels,
  type OriginalBundleFormState,
  type OriginalBundlePanelForm,
} from '@/lib/products/original-bundle'

type Props = {
  value: OriginalBundleFormState
  onChange: (next: OriginalBundleFormState) => void
  productSlug: string
  disabled?: boolean
  validationMessage?: string
  onUploadError?: (message: string) => void
}

export default function OriginalBundleFormSection({
  value,
  onChange,
  productSlug,
  disabled = false,
  validationMessage,
  onUploadError,
}: Props) {
  const [uploadingPanelId, setUploadingPanelId] = useState<string | null>(null)

  const applyChange = (next: OriginalBundleFormState) => {
    onChange(normalizeOriginalBundleFormForSave(next))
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

  const updatePanel = (panelId: string, patch: Partial<OriginalBundlePanelForm>) => {
    applyChange({
      ...value,
      panels: value.panels.map((p) => (p.id === panelId ? { ...p, ...patch } : p)),
    })
  }

  const addPanel = () => {
    const nextIndex = value.panels.length + 1
    const panel: OriginalBundlePanelForm = {
      id: createOriginalPanelId(`panel-${nextIndex}`),
      label: `Panel ${nextIndex}`,
      sortOrder: value.panels.length,
      priceUsd: '',
    }
    applyChange({ ...value, panels: [...value.panels, panel] })
  }

  const removePanel = (panelId: string) => {
    if (value.panels.length <= 2) return
    applyChange({
      ...value,
      panels: value.panels
        .filter((p) => p.id !== panelId)
        .map((p, i) => ({ ...p, sortOrder: i })),
    })
  }

  const movePanel = (panelId: string, direction: -1 | 1) => {
    const ordered = sortOriginalPanels(value.panels)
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

  return (
    <div className="admin-print-bundle" style={{ marginTop: 8 }}>
      <label className="admin-new-product-checkbox" style={{ marginBottom: 12 }}>
        <input
          type="checkbox"
          checked={value.enabled}
          disabled={disabled}
          onChange={(e) =>
            applyChange({
              ...value,
              enabled: e.target.checked,
            })
          }
        />
        <span>Enable set / single for this original</span>
      </label>
      <p className="form-help" style={{ marginTop: 6 }}>
        The <strong>Primary Image</strong> above is the full set. Upload one image per panel for
        Single orders. Set a price for the full set (Pair / Triple / …) and a separate price for
        each panel. No sizes — these are originals.
      </p>

      {value.enabled ? (
        <>
          {validationMessage ? (
            <p className="admin-new-product-error" style={{ marginTop: 12 }}>
              {validationMessage}
            </p>
          ) : null}

          <div className="admin-print-bundle-labels" style={{ marginTop: 16 }}>
            <div className="form-group">
              <label className="form-label">Set edition label</label>
              <input
                className="form-input"
                value={value.editionLabels.set}
                disabled={disabled}
                placeholder={DEFAULT_ORIGINAL_EDITION_LABELS.set}
                onChange={(e) =>
                  applyChange({
                    ...value,
                    editionLabels: { ...value.editionLabels, set: e.target.value },
                  })
                }
              />
              <p className="form-help">e.g. Pair, Set, Triple</p>
            </div>
            <div className="form-group">
              <label className="form-label">Single edition label</label>
              <input
                className="form-input"
                value={value.editionLabels.individual}
                disabled={disabled}
                placeholder={DEFAULT_ORIGINAL_EDITION_LABELS.individual}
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
                placeholder={DEFAULT_ORIGINAL_PANEL_SECTION_LABEL}
                onChange={(e) =>
                  applyChange({ ...value, panelSectionLabel: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 8 }}>
            <label className="form-label">Set / pair price (USD) *</label>
            <div className="admin-frame-slot-price">
              <span className="admin-frame-slot-price-prefix" aria-hidden>
                $
              </span>
              <input
                className="admin-frame-slot-price-input"
                inputMode="decimal"
                value={value.setPriceUsd}
                disabled={disabled}
                placeholder="7000.00"
                onChange={(e) => applyChange({ ...value, setPriceUsd: e.target.value })}
              />
            </div>
            <p className="form-help">Price when the shopper buys the full set.</p>
          </div>

          <div className="admin-print-bundle-panels" style={{ marginTop: 20 }}>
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
            <p className="form-help" style={{ marginBottom: 12 }}>
              Two panels = Pair. Add a third for Triple, and so on. Each needs its own image and
              Single price.
            </p>

            {sortOriginalPanels(value.panels).map((panel, index, arr) => (
              <div key={panel.id} className="admin-print-bundle-panel-row admin-original-bundle-panel-row">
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
                  placeholder={`Panel ${index + 1}`}
                  aria-label="Panel label"
                  onChange={(e) => updatePanel(panel.id, { label: e.target.value })}
                />
                <div className="admin-frame-slot-price">
                  <span className="admin-frame-slot-price-prefix" aria-hidden>
                    $
                  </span>
                  <input
                    className="admin-frame-slot-price-input"
                    inputMode="decimal"
                    value={panel.priceUsd}
                    disabled={disabled}
                    placeholder="3900.00"
                    aria-label={`${panel.label || 'Panel'} single price`}
                    onChange={(e) => updatePanel(panel.id, { priceUsd: e.target.value })}
                  />
                </div>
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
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
        </>
      ) : null}
    </div>
  )
}
