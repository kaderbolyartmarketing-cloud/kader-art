'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '../../../../lib/supabase/client'
import {
  ExternalLink,
  FolderTree,
  Layers3,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  X,
} from 'lucide-react'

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
  const [search, setSearch] = useState('')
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

  const filteredCategories = categories.filter((category) => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return [category.name, category.slug, category.description].join(' ').toLowerCase().includes(query)
  })
  const assignedProducts = categories.reduce(
    (total, category) => total + (category.product_categories?.length || 0),
    0
  )
  const emptyCategories = categories.filter(
    (category) => !category.product_categories?.length
  ).length

  return (
    <>
      <div className="admin-categories admin-dash">
        <div className="admin-categories-header admin-dash-header">
          <div className="admin-categories-title-section admin-dash-heading">
            <span className="admin-dash-eyebrow">Catalog / Organization</span>
            <h1 className="admin-categories-title">Categories</h1>
            <p className="admin-categories-subtitle">
              Organize products into storefront collections and maintain clean URLs.
            </p>
          </div>
          <div className="admin-products-actions">
            <button
              onClick={() => setIsModalOpen(true)}
              className="admin-dash-button admin-dash-button--primary"
            >
              <Plus aria-hidden /> Add category
            </button>
          </div>
        </div>

        <section className="admin-category-stats" aria-label="Category summary">
          <article><span className="is-green"><FolderTree aria-hidden /></span><div><small>Total categories</small><strong>{categories.length}</strong><p>Storefront destinations</p></div></article>
          <article><span className="is-blue"><Package aria-hidden /></span><div><small>Product assignments</small><strong>{assignedProducts}</strong><p>Across all categories</p></div></article>
          <article><span className="is-amber"><Tag aria-hidden /></span><div><small>Empty categories</small><strong>{emptyCategories}</strong><p>Ready for products</p></div></article>
        </section>

        <div className="admin-categories-list">
          <div className="admin-category-toolbar">
            <div>
              <h2>All categories</h2>
              <p>{filteredCategories.length} of {categories.length} categories</p>
            </div>
            <label className="admin-category-search">
              <Search aria-hidden />
              <span className="sr-only">Search categories</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search categories…" />
            </label>
          </div>
          {!categories || categories.length === 0 ? (
            <div className="admin-products-empty">
              <Layers3 className="admin-products-empty-icon" aria-hidden />
              <h3 className="admin-products-empty-title">No categories</h3>
              <p className="admin-products-empty-description">
                Get started by creating a new category.
              </p>
              <div className="admin-products-empty-actions">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="admin-dash-button admin-dash-button--primary"
                >
                  <Plus aria-hidden /> Add category
                </button>
              </div>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="admin-products-empty">
              <Search className="admin-products-empty-icon" aria-hidden />
              <h3 className="admin-products-empty-title">No matching categories</h3>
              <p className="admin-products-empty-description">Try a different name, slug, or description.</p>
            </div>
          ) : (
            <ul className="admin-categories-list-items">
              {filteredCategories.map((category) => (
                <li key={category.id} className="admin-categories-list-item">
                  <div className="admin-category-item">
                    <div className="admin-category-content">
                      <span className="admin-category-item-icon"><Tag aria-hidden /></span>
                      <div className="admin-category-info">
                        <h3 className="admin-category-name">
                          {category.name}
                        </h3>
                        <p className="admin-category-description">
                          {category.description || 'No description'}
                        </p>
                        <p className="admin-category-description">
                          <code>/{category.slug}</code>
                          <span>{category.product_categories?.length || 0} products</span>
                        </p>
                      </div>
                    </div>
                    <div className="admin-category-actions">
                      <Link
                        href={`/admin/categories/${category.id}/edit`}
                        className="admin-category-action"
                      >
                        <Pencil aria-hidden /> Edit
                      </Link>
                      <Link
                        href={`/artwork/${category.slug}`}
                        target="_blank"
                        className="admin-category-action"
                      >
                        <ExternalLink aria-hidden /> View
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
          <div className="modal-container admin-category-modal" role="dialog" aria-modal="true" aria-labelledby="add-category-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="admin-category-modal-title">
                <span><Tag aria-hidden /></span>
                <div><h2 id="add-category-title" className="modal-title">Add category</h2><p>Create a new storefront destination.</p></div>
              </div>
              <button
                onClick={handleClose}
                className="modal-close"
                aria-label="Close modal"
              >
                <X className="modal-close-icon" aria-hidden />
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
