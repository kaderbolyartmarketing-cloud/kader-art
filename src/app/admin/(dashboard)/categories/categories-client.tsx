'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../../lib/supabase/client'

interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  product_categories?: Array<{
    products: {
      title: string
    }
  }>
}

interface CategoriesClientProps {
  initialCategories: Category[]
}

export default function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: ''
  })

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  const handleNameChange = (name: string) => {
    setFormData({
      ...formData,
      name,
      slug: generateSlug(name)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const supabase = createClient()

      // Check if slug already exists
      const { data: existingCategory } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', formData.slug)
        .single()

      if (existingCategory) {
        setError('A category with this slug already exists')
        setIsSubmitting(false)
        return
      }

      // Insert new category
      const { data, error: insertError } = await supabase
        .from('categories')
        .insert([
          {
            name: formData.name,
            slug: formData.slug,
            description: formData.description || null
          }
        ])
        .select()
        .single()

      if (insertError) {
        throw insertError
      }

      // Add to local state
      setCategories([...categories, data])

      // Reset form and close modal
      setFormData({ name: '', slug: '', description: '' })
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error creating category:', err)
      setError(err instanceof Error ? err.message : 'Failed to create category')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setIsModalOpen(false)
    setFormData({ name: '', slug: '', description: '' })
    setError(null)
  }

  return (
    <>
      <div className="admin-categories">
        <div className="admin-categories-header">
          <div className="admin-categories-title-section">
            <h1 className="admin-categories-title">Categories</h1>
            <p className="admin-categories-subtitle">
              Manage product categories
            </p>
          </div>
          <div className="admin-products-actions">
            <Link
              href="/admin"
              className="admin-button secondary"
            >
              Back to Dashboard
            </Link>
            <button
              onClick={() => setIsModalOpen(true)}
              className="admin-button primary"
            >
              Add Category
            </button>
          </div>
        </div>

        <div className="admin-categories-list">
          {!categories || categories.length === 0 ? (
            <div className="admin-products-empty">
              <svg
                className="admin-products-empty-icon"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <h3 className="admin-products-empty-title">No categories</h3>
              <p className="admin-products-empty-description">
                Get started by creating a new category.
              </p>
              <div className="admin-products-empty-actions">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="admin-button primary"
                >
                  Add Category
                </button>
              </div>
            </div>
          ) : (
            <ul className="admin-categories-list-items">
              {categories.map((category) => (
                <li key={category.id} className="admin-categories-list-item">
                  <div className="admin-category-item">
                    <div className="admin-category-content">
                      <div className="admin-category-info">
                        <h3 className="admin-category-name">
                          {category.name}
                        </h3>
                        <p className="admin-category-description">
                          {category.description || 'No description'}
                        </p>
                        <p className="admin-category-description">
                          Slug: {category.slug} | 
                          Products: {category.product_categories?.length || 0}
                        </p>
                      </div>
                    </div>
                    <div className="admin-category-actions">
                      <Link
                        href={`/admin/categories/${category.id}/edit`}
                        className="admin-category-link"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/artwork/${category.slug}`}
                        target="_blank"
                        className="admin-product-link secondary"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={handleClose}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Category</h2>
              <button
                onClick={handleClose}
                className="modal-close"
                aria-label="Close modal"
              >
                <svg
                  className="modal-close-icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              {error && (
                <div className="form-error">
                  <svg
                    className="form-error-icon"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <p>{error}</p>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="form-input"
                  placeholder="e.g., Paintings, Sculptures, Prints"
                  required
                />
                <p className="form-help">
                  The name of the category as it will appear on your site
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="slug" className="form-label">
                  URL Slug <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="form-input"
                  placeholder="e.g., paintings"
                  required
                />
                <p className="form-help">
                  URL-friendly version (auto-generated from name, can be edited)
                </p>
                <div className="form-preview">
                  <span className="form-preview-label">URL Preview:</span>
                  <code className="form-preview-url">
                    /artwork/{formData.slug || 'slug'}
                  </code>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="description" className="form-label">
                  Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-textarea"
                  rows={3}
                  placeholder="Optional description for this category"
                />
                <p className="form-help">
                  This will be used for SEO and may be displayed on category pages
                </p>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={handleClose}
                  className="admin-button secondary"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-button primary"
                  disabled={isSubmitting || !formData.name || !formData.slug}
                >
                  {isSubmitting ? 'Creating...' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
