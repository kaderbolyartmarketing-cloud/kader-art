'use client'

import { useState } from 'react'
import { ChevronDown, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  cloneApplyTo,
  createPrintSizeId,
  EMPTY_PRINT_SIZE_APPLY_TO,
  formatPrintSizeLabel,
  sortPrintSizes,
  sizeAppliesToSlot,
  sizeDimensionKey,
  toggleApplyToSlot,
  validatePrintSizeCatalog,
  type CatalogApplyToSlot,
  type PrintMaterialKey,
  type PrintSizeDefinition,
  type PrintSizeUnit,
} from '@/lib/products/print-sizes'

type Props = {
  sizes: PrintSizeDefinition[]
  onChange: (sizes: PrintSizeDefinition[], rename?: { from: string; to: string }) => void
  onSave: () => Promise<void>
  saving: boolean
  notice: { type: 'ok' | 'warn'; text: string } | null
  disabled?: boolean
}

type SizeDraft = {
  width: string
  height: string
  unit: PrintSizeUnit
}

const CANVAS_SLOTS: { slot: CatalogApplyToSlot; short: string; title: string }[] = [
  { slot: 'fullFrame', short: 'Full', title: 'Full Frame' },
  { slot: 'scrollFrame', short: 'Scroll', title: 'Scroll Frame' },
  { slot: 'unframe', short: 'Unframed', title: 'Unframed' },
]

const PAPER_SLOTS: { slot: CatalogApplyToSlot; short: string; title: string }[] = [
  { slot: 'fullFrame', short: 'Full', title: 'Full Frame' },
  { slot: 'unframe', short: 'Unframe', title: 'Unframe' },
]

function draftFromSize(size: PrintSizeDefinition): SizeDraft {
  return {
    width: size.width > 0 ? String(size.width) : '',
    height: size.height > 0 ? String(size.height) : '',
    unit: size.unit === 'ft' ? 'ft' : 'in',
  }
}

export default function PrintSizeCatalogEditor({
  sizes,
  onChange,
  onSave,
  saving,
  notice,
  disabled = false,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<SizeDraft>({ width: '', height: '', unit: 'in' })
  const [localError, setLocalError] = useState<string | null>(null)
  const [listOpen, setListOpen] = useState(false)

  const sorted = sortPrintSizes(sizes)

  const updateSizes = (next: PrintSizeDefinition[], rename?: { from: string; to: string }) => {
    onChange(next, rename)
  }

  const startEdit = (size: PrintSizeDefinition) => {
    setEditingId(size.id)
    setDraft(draftFromSize(size))
    setLocalError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft({ width: '', height: '', unit: 'in' })
    setLocalError(null)
  }

  const commitEdit = (id: string) => {
    const width = Number(draft.width)
    const height = Number(draft.height)
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      setLocalError('Enter positive width and height.')
      return
    }
    const unit = draft.unit
    const dimKey = sizeDimensionKey({ width, height, unit })
    const duplicate = sizes.some(
      (s) => s.id !== id && sizeDimensionKey(s) === dimKey
    )
    if (duplicate) {
      setLocalError('Another size already uses these dimensions.')
      return
    }
    const prev = sizes.find((s) => s.id === id)
    const next = sizes.map((s) =>
      s.id === id ? { ...s, width, height, unit } : s
    )
    const rename =
      prev && prev.id.trim() && prev.id.trim() !== id ? { from: prev.id.trim(), to: id } : undefined
    updateSizes(next, rename)
    setEditingId(null)
    setDraft({ width: '', height: '', unit: 'in' })
    setLocalError(null)
  }

  const addSize = () => {
    const nextOrder = sizes.length > 0 ? Math.max(...sizes.map((s) => s.sortOrder)) + 1 : 0
    const entry: PrintSizeDefinition = {
      id: createPrintSizeId(),
      width: 0,
      height: 0,
      unit: 'in',
      sortOrder: nextOrder,
      applyTo: cloneApplyTo(EMPTY_PRINT_SIZE_APPLY_TO),
    }
    updateSizes([...sizes, entry])
    setListOpen(true)
    setEditingId(entry.id)
    setDraft({ width: '', height: '', unit: 'in' })
    setLocalError(null)
  }

  const removeSize = (id: string) => {
    const removed = sizes.find((s) => s.id === id)
    updateSizes(
      sizes.filter((s) => s.id !== id),
      removed?.id ? { from: removed.id, to: '' } : undefined
    )
    if (editingId === id) cancelEdit()
  }

  const moveSize = (id: string, direction: -1 | 1) => {
    const ordered = sortPrintSizes(sizes)
    const index = ordered.findIndex((s) => s.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ordered.length) return
    const reordered = [...ordered]
    const [item] = reordered.splice(index, 1)
    reordered.splice(target, 0, item)
    updateSizes(reordered.map((s, i) => ({ ...s, sortOrder: i })))
  }

  const toggleSlot = (id: string, material: PrintMaterialKey, slot: CatalogApplyToSlot, enabled: boolean) => {
    updateSizes(
      sizes.map((s) =>
        s.id === id
          ? { ...s, applyTo: toggleApplyToSlot(s.applyTo, material, slot, enabled) }
          : s
      )
    )
  }

  const handleSave = async () => {
    const err = validatePrintSizeCatalog(sizes)
    if (err) {
      setLocalError(err)
      return
    }
    if (sizes.some((s) => s.width <= 0 || s.height <= 0)) {
      setLocalError('Finish editing or remove incomplete size rows before saving.')
      return
    }
    setLocalError(null)
    await onSave()
  }

  const renderPills = (
    size: PrintSizeDefinition,
    material: PrintMaterialKey,
    slots: typeof CANVAS_SLOTS | typeof PAPER_SLOTS
  ) => (
    <div className="admin-print-size-catalog-pills" role="group">
      {slots.map(({ slot, short, title }) => {
        const active = sizeAppliesToSlot(size, material, slot)
        return (
          <button
            key={`${size.id}-${material}-${slot}`}
            type="button"
            className={`admin-print-size-catalog-pill${active ? ' active' : ''}`}
            title={`${material === 'canvas' ? 'Canvas' : 'Paper'} · ${title}`}
            disabled={disabled || saving}
            aria-pressed={active}
            onClick={() => toggleSlot(size.id, material, slot, !active)}
          >
            {short}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="admin-print-size-catalog">
      <div className="admin-print-size-catalog-header">
        <div className="admin-print-size-catalog-header-main">
          <button
            type="button"
            className="admin-print-size-catalog-collapse"
            onClick={() => setListOpen((open) => !open)}
            aria-expanded={listOpen}
          >
            <ChevronDown className={`admin-print-size-catalog-chevron${listOpen ? ' open' : ''}`} size={18} />
            <div>
              <h3 className="admin-print-size-catalog-title">Print size catalog</h3>
              <p className="form-help" style={{ margin: 0 }}>
                Global sizes shared across all print products. Set width, height, and unit (ft or in), then save.
              </p>
            </div>
          </button>
        </div>
        <button
          type="button"
          className="admin-button secondary"
          onClick={addSize}
          disabled={disabled || saving}
        >
          <Plus className="w-4 h-4" aria-hidden />
          Add size
        </button>
      </div>

      {(localError || notice) && (
        <div
          className={
            notice?.type === 'ok' && !localError
              ? 'admin-print-size-catalog-banner ok'
              : 'admin-print-size-catalog-banner warn'
          }
          role="status"
        >
          {localError || notice?.text}
        </div>
      )}

      {listOpen ? (
        <>
          <div className="admin-print-size-catalog-table-wrap">
            <div className="admin-print-size-catalog-table" role="table" aria-label="Print size catalog">
              <div className="admin-print-size-catalog-table-head" role="row">
                <span role="columnheader" aria-label="Reorder" />
                <span role="columnheader">Size</span>
                <span role="columnheader">Canvas</span>
                <span role="columnheader">Paper</span>
                <span role="columnheader" aria-label="Actions" />
              </div>

              {sorted.map((size) => {
                const isEditing = editingId === size.id
                const displayLabel =
                  size.width > 0 && size.height > 0
                    ? formatPrintSizeLabel(size)
                    : size.label || '(incomplete)'
                return (
                  <div key={size.id} className="admin-print-size-catalog-table-row" role="row">
                    <div className="admin-print-size-catalog-item-order" aria-hidden>
                      <button
                        type="button"
                        className="admin-print-size-catalog-order-btn"
                        title="Move up"
                        disabled={disabled || saving || sorted[0]?.id === size.id}
                        onClick={() => moveSize(size.id, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="admin-print-size-catalog-order-btn"
                        title="Move down"
                        disabled={disabled || saving || sorted[sorted.length - 1]?.id === size.id}
                        onClick={() => moveSize(size.id, 1)}
                      >
                        ↓
                      </button>
                      <GripVertical className="admin-print-size-catalog-grip" strokeWidth={1.5} />
                    </div>

                    <div className="admin-print-size-catalog-size-cell" role="cell">
                      {isEditing ? (
                        <div className="admin-print-size-dimension-editor">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            className="form-input admin-print-size-catalog-input admin-print-size-dim-input"
                            value={draft.width}
                            onChange={(e) => setDraft((d) => ({ ...d, width: e.target.value }))}
                            placeholder="W"
                            aria-label="Width"
                            autoFocus
                            disabled={disabled || saving}
                          />
                          <span aria-hidden>×</span>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            className="form-input admin-print-size-catalog-input admin-print-size-dim-input"
                            value={draft.height}
                            onChange={(e) => setDraft((d) => ({ ...d, height: e.target.value }))}
                            placeholder="H"
                            aria-label="Height"
                            disabled={disabled || saving}
                          />
                          <div className="admin-print-size-unit-toggle" role="group" aria-label="Unit">
                            <button
                              type="button"
                              className={`admin-print-size-unit-btn${draft.unit === 'in' ? ' active' : ''}`}
                              disabled={disabled || saving}
                              onClick={() => setDraft((d) => ({ ...d, unit: 'in' }))}
                            >
                              in
                            </button>
                            <button
                              type="button"
                              className={`admin-print-size-unit-btn${draft.unit === 'ft' ? ' active' : ''}`}
                              disabled={disabled || saving}
                              onClick={() => setDraft((d) => ({ ...d, unit: 'ft' }))}
                            >
                              ft
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="admin-print-size-catalog-label">{displayLabel}</span>
                      )}
                    </div>

                    <div role="cell">{renderPills(size, 'canvas', CANVAS_SLOTS)}</div>
                    <div role="cell">{renderPills(size, 'paper', PAPER_SLOTS)}</div>

                    <div className="admin-print-size-catalog-item-actions" role="cell">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            className="admin-button primary"
                            disabled={disabled || saving}
                            onClick={() => commitEdit(size.id)}
                          >
                            Done
                          </button>
                          <button
                            type="button"
                            className="admin-button secondary"
                            disabled={disabled || saving}
                            onClick={cancelEdit}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="admin-print-size-catalog-icon-btn"
                            title="Edit dimensions"
                            disabled={disabled || saving}
                            onClick={() => startEdit(size)}
                          >
                            <Pencil size={16} aria-hidden />
                          </button>
                          <button
                            type="button"
                            className="admin-print-size-catalog-icon-btn danger"
                            title="Remove size"
                            disabled={disabled || saving}
                            onClick={() => removeSize(size.id)}
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {sorted.length === 0 ? (
            <p className="form-help">No sizes yet. Add at least one size for print products.</p>
          ) : null}
        </>
      ) : (
        <p className="form-help admin-print-size-catalog-collapsed-summary">
          {sorted.length} size{sorted.length === 1 ? '' : 's'} in catalog
        </p>
      )}

      {listOpen ? (
        <div className="admin-print-size-catalog-footer">
          <p className="form-help admin-print-size-catalog-footer-note">
            Saving updates the global catalog. Sizes already on other products stay until you change those products.
          </p>
          <button
            type="button"
            className="admin-button primary"
            onClick={() => void handleSave()}
            disabled={disabled || saving || sorted.length === 0}
          >
            {saving ? 'Saving catalog…' : 'Save size catalog'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
