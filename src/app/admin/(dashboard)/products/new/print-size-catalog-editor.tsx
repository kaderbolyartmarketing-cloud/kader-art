'use client'

import { useState } from 'react'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  createPrintSizeId,
  sortPrintSizes,
  validatePrintSizeCatalog,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'

type Props = {
  sizes: PrintSizeDefinition[]
  onChange: (sizes: PrintSizeDefinition[], rename?: { from: string; to: string }) => void
  onSave: () => Promise<void>
  saving: boolean
  notice: { type: 'ok' | 'warn'; text: string } | null
  disabled?: boolean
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
  const [draftLabel, setDraftLabel] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const sorted = sortPrintSizes(sizes)

  const startEdit = (size: PrintSizeDefinition) => {
    setEditingId(size.id)
    setDraftLabel(size.label)
    setLocalError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraftLabel('')
    setLocalError(null)
  }

  const commitEdit = (id: string) => {
    const label = draftLabel.trim()
    if (!label) {
      setLocalError('Label cannot be empty.')
      return
    }
    const duplicate = sizes.some((s) => s.id !== id && s.label.trim().toLowerCase() === label.toLowerCase())
    if (duplicate) {
      setLocalError('Another size already uses this label.')
      return
    }
    const prev = sizes.find((s) => s.id === id)
    const next = sizes.map((s) => (s.id === id ? { ...s, label } : s))
    const rename =
      prev && prev.label.trim() && prev.label.trim() !== label
        ? { from: prev.label.trim(), to: label }
        : undefined
    onChange(next, rename)
    setEditingId(null)
    setDraftLabel('')
    setLocalError(null)
  }

  const addSize = () => {
    const nextOrder = sizes.length > 0 ? Math.max(...sizes.map((s) => s.sortOrder)) + 1 : 0
    const entry: PrintSizeDefinition = {
      id: createPrintSizeId(),
      label: '',
      sortOrder: nextOrder,
    }
    onChange([...sizes, entry])
    setEditingId(entry.id)
    setDraftLabel('')
    setLocalError(null)
  }

  const removeSize = (id: string) => {
    const removed = sizes.find((s) => s.id === id)
    onChange(
      sizes.filter((s) => s.id !== id),
      removed?.label.trim() ? { from: removed.label.trim(), to: '' } : undefined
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
    onChange(reordered.map((s, i) => ({ ...s, sortOrder: i })))
  }

  const handleSave = async () => {
    const trimmed = sizes.map((s) => ({ ...s, label: s.label.trim() }))
    const err = validatePrintSizeCatalog(trimmed.filter((s) => s.label))
    if (err) {
      setLocalError(err)
      return
    }
    if (trimmed.some((s) => !s.label)) {
      setLocalError('Finish editing or remove empty size rows before saving.')
      return
    }
    setLocalError(null)
    await onSave()
  }

  return (
    <div className="admin-print-size-catalog">
      <div className="admin-print-size-catalog-header">
        <div>
          <h3 className="admin-print-size-catalog-title">Print size catalog</h3>
          <p className="form-help" style={{ margin: 0 }}>
            Sizes listed here appear as options below. Save the catalog after adding or renaming sizes.
          </p>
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

      <ul className="admin-print-size-catalog-list">
        {sorted.map((size) => {
          const isEditing = editingId === size.id
          return (
            <li key={size.id} className="admin-print-size-catalog-item">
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
              {isEditing ? (
                <input
                  type="text"
                  className="form-input admin-print-size-catalog-input"
                  value={draftLabel}
                  onChange={(e) => setDraftLabel(e.target.value)}
                  placeholder={'e.g. XS (24" x 36")'}
                  autoFocus
                  disabled={disabled || saving}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitEdit(size.id)
                    }
                    if (e.key === 'Escape') cancelEdit()
                  }}
                />
              ) : (
                <span className="admin-print-size-catalog-label">{size.label || '(empty)'}</span>
              )}
              <div className="admin-print-size-catalog-item-actions">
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
                      title="Edit label"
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
            </li>
          )
        })}
      </ul>

      {sorted.length === 0 ? (
        <p className="form-help">No sizes yet. Add at least one size for print products.</p>
      ) : null}

      <div className="admin-print-size-catalog-footer">
        <button
          type="button"
          className="admin-button primary"
          onClick={() => void handleSave()}
          disabled={disabled || saving || sorted.length === 0}
        >
          {saving ? 'Saving catalog…' : 'Save size catalog'}
        </button>
      </div>
    </div>
  )
}
