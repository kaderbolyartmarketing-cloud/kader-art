'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export interface CategoryEditInitial {
  id: string
  name: string
  slug: string
  description: string | null
  parent_id: string | null
  productCount: number
}

export interface ParentOption {
  id: string
  name: string
  slug: string
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

interface CategoryEditFormProps {
  initial: CategoryEditInitial
  /** Top-level categories that can be a parent (excludes this category). */
  parentOptions: ParentOption[]
  /** When false, `parent_id` is hidden (column missing in DB). */
  hierarchyEnabled: boolean
}

export default function CategoryEditForm({ initial, parentOptions, hierarchyEnabled }: CategoryEditFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [slug, setSlug] = useState(initial.slug)
  const [description, setDescription] = useState(initial.description ?? '')
  const [parentId, setParentId] = useState<string>(initial.parent_id ?? '')
  const [slugTouched, setSlugTouched] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parentSelectOptions = useMemo(() => {
    const opts = [...parentOptions].sort((a, b) => a.name.localeCompare(b.name))
    return opts
  }, [parentOptions])

  const handleNameChange = (value: string) => {
    setName(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const supabase = createClient()
      const payload: Record<string, unknown> = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
        updated_at: new Date().toISOString(),
      }
      if (hierarchyEnabled) {
        payload.parent_id = parentId || null
      }

      const { error: updateError } = await supabase.from('categories').update(payload).eq('id', initial.id)

      if (updateError) {
        throw updateError
      }

      router.push('/admin/categories')
      router.refresh()
    } catch (err) {
      console.error(err)
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: string }).message)
          : 'Failed to save category'
      setError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="admin-products">
      <div className="admin-products-header">
        <div className="admin-products-title-section">
          <h1 className="admin-products-title">Edit category</h1>
          <p className="admin-products-subtitle">
            {initial.productCount} product{initial.productCount === 1 ? '' : 's'} linked to this category.
          </p>
        </div>
        <div className="admin-products-actions">
          <Link href="/admin/categories" className="admin-button secondary">
            Cancel
          </Link>
        </div>
      </div>

      <div className="admin-products-list">
        <form onSubmit={handleSubmit} className="admin-new-product-form">
          {error ? <p className="admin-new-product-error">{error}</p> : null}

          <section className="admin-new-product-section">
            <h2 className="admin-new-product-section-title">Details</h2>

            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Name *
              </label>
              <input
                id="name"
                className="form-input"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="slug" className="form-label">
                URL slug *
              </label>
              <input
                id="slug"
                className="form-input"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(slugify(e.target.value))
                }}
                required
              />
              <p className="form-help">
                Used in storefront paths (e.g. <code>/artwork/{slug || 'slug'}</code>). Changing it updates links.
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                className="form-textarea"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional — SEO and category pages"
              />
            </div>

            {hierarchyEnabled ? (
              <div className="form-group">
                <label htmlFor="parent_id" className="form-label">
                  Parent (sub-collection)
                </label>
                <select
                  id="parent_id"
                  className="form-input"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                >
                  <option value="">Top-level artwork category</option>
                  {parentSelectOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
                <p className="form-help">
                  Choose a parent to make this a sub-collection (e.g. Abstracts under Paintings). Leave as top-level
                  for main areas like Pottery or Furniture.
                </p>
              </div>
            ) : null}

            <div className="admin-products-actions" style={{ marginTop: 16 }}>
              <button type="submit" className="admin-button primary" disabled={isSubmitting || !name.trim() || !slug.trim()}>
                {isSubmitting ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  )
}
