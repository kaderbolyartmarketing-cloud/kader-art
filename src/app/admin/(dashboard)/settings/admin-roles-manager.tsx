'use client'

import { useMemo, useState } from 'react'
import { Plus, Trash2, Pencil, X } from 'lucide-react'
import {
  ADMIN_PAGE_DEFINITIONS,
  adminPageKeyLabel,
  type AdminPageKey,
} from '@/lib/auth/admin-pages'

export type AdminRoleRecord = {
  id: string
  slug: string
  name: string
  description: string | null
  page_keys: string[]
  is_system: boolean
}

type Props = {
  initialRoles: AdminRoleRecord[]
  onRolesChange?: (roles: AdminRoleRecord[]) => void
}

const emptyDraft = {
  name: '',
  description: '',
  page_keys: [] as AdminPageKey[],
}

export default function AdminRolesManager({ initialRoles, onRolesChange }: Props) {
  const [roles, setRoles] = useState(initialRoles)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const editableRoles = useMemo(
    () => roles.filter((r) => r.slug !== 'super_admin'),
    [roles]
  )

  const notify = (next: AdminRoleRecord[]) => {
    setRoles(next)
    onRolesChange?.(next)
  }

  const togglePageKey = (key: AdminPageKey) => {
    setDraft((prev) => ({
      ...prev,
      page_keys: prev.page_keys.includes(key)
        ? prev.page_keys.filter((k) => k !== key)
        : [...prev.page_keys, key],
    }))
  }

  const startCreate = () => {
    setEditingId(null)
    setDraft(emptyDraft)
    setIsCreating(true)
    setError(null)
  }

  const startEdit = (role: AdminRoleRecord) => {
    setIsCreating(false)
    setEditingId(role.id)
    setDraft({
      name: role.name,
      description: role.description || '',
      page_keys: role.page_keys.filter((k): k is AdminPageKey =>
        ADMIN_PAGE_DEFINITIONS.some((p) => p.key === k)
      ),
    })
    setError(null)
  }

  const cancelForm = () => {
    setEditingId(null)
    setIsCreating(false)
    setDraft(emptyDraft)
    setError(null)
  }

  const saveRole = async () => {
    setError(null)
    if (!draft.name.trim()) {
      setError('Role name is required')
      return
    }
    if (draft.page_keys.length === 0) {
      setError('Select at least one page for this role')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        page_keys: draft.page_keys,
      }

      const url = editingId ? `/api/admin/roles/${editingId}` : '/api/admin/roles'
      const res = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not save role')
        return
      }

      const saved = data.role as AdminRoleRecord
      if (editingId) {
        notify(roles.map((r) => (r.id === editingId ? saved : r)))
      } else {
        notify([...roles, saved].sort((a, b) => a.name.localeCompare(b.name)))
      }
      cancelForm()
    } catch {
      setError('Could not save role')
    } finally {
      setSaving(false)
    }
  }

  const deleteRole = async (role: AdminRoleRecord) => {
    if (role.is_system) return
    if (!confirm(`Delete role "${role.name}"? Users must be reassigned first.`)) return

    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/roles/${role.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not delete role')
        return
      }
      notify(roles.filter((r) => r.id !== role.id))
    } catch {
      setError('Could not delete role')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-roles-manager">
      <div className="admin-settings-section-header" style={{ marginBottom: 12 }}>
        <div>
          <h3 className="admin-settings-section-title" style={{ fontSize: 16 }}>
            Roles & page access
          </h3>
          <p className="admin-settings-section-description">
            Create roles and choose which admin pages each role can access.
          </p>
        </div>
        {!isCreating && !editingId && (
          <button type="button" className="admin-button secondary" onClick={startCreate} disabled={saving}>
            <Plus className="w-4 h-4" />
            New role
          </button>
        )}
      </div>

      {error ? <p className="admin-new-product-error">{error}</p> : null}

      {(isCreating || editingId) && (
        <div className="admin-roles-form-card">
          <div className="admin-roles-form-head">
            <h4>{editingId ? 'Edit role' : 'Create role'}</h4>
            <button type="button" className="admin-modal-close" onClick={cancelForm} aria-label="Cancel">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Role name *</label>
            <input
              className="admin-form-input"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Content Editor"
              disabled={saving || (editingId ? roles.find((r) => r.id === editingId)?.is_system : false)}
            />
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Description</label>
            <input
              className="admin-form-input"
              value={draft.description}
              onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional"
              disabled={saving}
            />
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Page access *</label>
            <div className="admin-roles-page-grid">
              {ADMIN_PAGE_DEFINITIONS.map((page) => (
                <label key={page.key} className="admin-new-product-checkbox">
                  <input
                    type="checkbox"
                    checked={draft.page_keys.includes(page.key)}
                    onChange={() => togglePageKey(page.key)}
                    disabled={saving}
                  />
                  <span>{page.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="admin-modal-footer" style={{ marginTop: 12, paddingTop: 0, borderTop: 0 }}>
            <button type="button" className="admin-button secondary" onClick={cancelForm} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="admin-button primary" onClick={saveRole} disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save role' : 'Create role'}
            </button>
          </div>
        </div>
      )}

      <div className="admin-roles-list">
        {editableRoles.map((role) => (
          <div key={role.id} className="admin-roles-card">
            <div className="admin-roles-card-head">
              <div>
                <h4 className="admin-roles-card-title">
                  {role.name}
                  {role.is_system ? <span className="admin-user-badge">System</span> : null}
                </h4>
                {role.description ? (
                  <p className="admin-roles-card-description">{role.description}</p>
                ) : null}
              </div>
              <div className="admin-roles-card-actions">
                <button
                  type="button"
                  className="admin-print-size-catalog-icon-btn"
                  title="Edit role"
                  onClick={() => startEdit(role)}
                  disabled={saving || role.slug === 'super_admin'}
                >
                  <Pencil size={16} />
                </button>
                {!role.is_system ? (
                  <button
                    type="button"
                    className="admin-print-size-catalog-icon-btn danger"
                    title="Delete role"
                    onClick={() => deleteRole(role)}
                    disabled={saving}
                  >
                    <Trash2 size={16} />
                  </button>
                ) : null}
              </div>
            </div>
            <p className="admin-roles-page-tags">
              {role.page_keys.includes('*')
                ? 'All pages'
                : role.page_keys.map((k) => adminPageKeyLabel(k as AdminPageKey)).join(' · ') ||
                  'No pages assigned'}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
