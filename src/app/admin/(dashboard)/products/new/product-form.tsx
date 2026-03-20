'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface CategoryOption {
  id: string
  name: string
  slug: string
}

interface NewProductFormProps {
  categories: CategoryOption[]
}

interface FormState {
  title: string
  slug: string
  description: string
  status: 'draft' | 'published'
  brand: string
  dimensions: string
  medium: string
  year: string
  isPrint: boolean
  sku: string
  option1: string
  option2: string
  option3: string
  price: string
  compareAtPrice: string
  quantity: string
  lowStockThreshold: string
  imageUrl: string
  imageAlt: string
}

const initialState: FormState = {
  title: '',
  slug: '',
  description: '',
  status: 'draft',
  brand: '',
  dimensions: '',
  medium: '',
  year: '',
  isPrint: false,
  sku: '',
  option1: '',
  option2: '',
  option3: '',
  price: '',
  compareAtPrice: '',
  quantity: '0',
  lowStockThreshold: '5',
  imageUrl: '',
  imageAlt: '',
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function NewProductForm({ categories }: NewProductFormProps) {
  const router = useRouter()
  const [form, setForm] = useState<FormState>(initialState)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([])
  const [slugTouched, setSlugTouched] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const selectedCategorySlug = useMemo(() => {
    const firstSelectedCategory = categories.find((category) => selectedCategoryIds.includes(category.id))
    return firstSelectedCategory?.slug || 'category-slug'
  }, [categories, selectedCategoryIds])

  const storefrontPreview = useMemo(
    () => `/artwork/${selectedCategorySlug}/${form.slug || 'your-product-slug'}/1`,
    [selectedCategorySlug, form.slug]
  )

  const handleTitleChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }))
  }

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategoryIds((prev) => (
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    ))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (selectedCategoryIds.length === 0) {
      setError('Please select at least one category.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/admin/products/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,
          categoryIds: selectedCategoryIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create product')
      }

      router.push('/admin/products')
      router.refresh()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Failed to create product')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="admin-products">
      <div className="admin-products-header">
        <div className="admin-products-title-section">
          <h1 className="admin-products-title">Add Product</h1>
          <p className="admin-products-subtitle">
            Create one product with pricing, inventory, and category mapping.
          </p>
        </div>
        <div className="admin-products-actions">
          <Link href="/admin/products" className="admin-button secondary">
            Cancel
          </Link>
        </div>
      </div>

      <div className="admin-products-list">
        <form onSubmit={handleSubmit} className="admin-new-product-form">
          {error && <p className="admin-new-product-error">{error}</p>}

          <div className="admin-new-product-grid">
            <section className="admin-new-product-section">
              <h2 className="admin-new-product-section-title">Product Details</h2>

              <div className="form-group">
                <label htmlFor="title" className="form-label">Title *</label>
                <input
                  id="title"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g., Golden Horizon"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="slug" className="form-label">Slug *</label>
                <input
                  id="slug"
                  className="form-input"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                  }}
                  placeholder="golden-horizon"
                  required
                />
                <p className="form-help">URL preview: <code>{storefrontPreview}</code></p>
              </div>

              <div className="form-group">
                <label htmlFor="description" className="form-label">Description</label>
                <textarea
                  id="description"
                  className="form-textarea"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Short product description"
                />
              </div>

              <div className="admin-new-product-fields-2">
                <div className="form-group">
                  <label htmlFor="status" className="form-label">Status *</label>
                  <select
                    id="status"
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as 'draft' | 'published' }))}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="brand" className="form-label">Brand</label>
                  <input
                    id="brand"
                    className="form-input"
                    value={form.brand}
                    onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))}
                    placeholder="Optional brand"
                  />
                </div>
              </div>

              <div className="admin-new-product-fields-3">
                <div className="form-group">
                  <label htmlFor="dimensions" className="form-label">Dimensions</label>
                  <input
                    id="dimensions"
                    className="form-input"
                    value={form.dimensions}
                    onChange={(e) => setForm((prev) => ({ ...prev, dimensions: e.target.value }))}
                    placeholder='e.g., 24 x 36 inches'
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="medium" className="form-label">Medium</label>
                  <input
                    id="medium"
                    className="form-input"
                    value={form.medium}
                    onChange={(e) => setForm((prev) => ({ ...prev, medium: e.target.value }))}
                    placeholder="e.g., Oil on canvas"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="year" className="form-label">Year</label>
                  <input
                    id="year"
                    className="form-input"
                    value={form.year}
                    onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                    placeholder="e.g., 2026"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="admin-new-product-checkbox">
                  <input
                    type="checkbox"
                    checked={form.isPrint}
                    onChange={(e) => setForm((prev) => ({ ...prev, isPrint: e.target.checked }))}
                  />
                  <span>This item is a print product</span>
                </label>
              </div>
            </section>

            <section className="admin-new-product-section">
              <h2 className="admin-new-product-section-title">Variant, Pricing, Inventory</h2>

              <div className="form-group">
                <label htmlFor="sku" className="form-label">SKU *</label>
                <input
                  id="sku"
                  className="form-input"
                  value={form.sku}
                  onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value }))}
                  placeholder="e.g., KB-ORIGINAL-001"
                  required
                />
              </div>

              <div className="admin-new-product-fields-3">
                <div className="form-group">
                  <label htmlFor="option1" className="form-label">Option 1</label>
                  <input
                    id="option1"
                    className="form-input"
                    value={form.option1}
                    onChange={(e) => setForm((prev) => ({ ...prev, option1: e.target.value }))}
                    placeholder="e.g., Size"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="option2" className="form-label">Option 2</label>
                  <input
                    id="option2"
                    className="form-input"
                    value={form.option2}
                    onChange={(e) => setForm((prev) => ({ ...prev, option2: e.target.value }))}
                    placeholder="e.g., Frame"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="option3" className="form-label">Option 3</label>
                  <input
                    id="option3"
                    className="form-input"
                    value={form.option3}
                    onChange={(e) => setForm((prev) => ({ ...prev, option3: e.target.value }))}
                    placeholder="e.g., Finish"
                  />
                </div>
              </div>

              <div className="admin-new-product-fields-2">
                <div className="form-group">
                  <label htmlFor="price" className="form-label">Price (USD) *</label>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="250.00"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="compareAtPrice" className="form-label">Compare At Price (USD)</label>
                  <input
                    id="compareAtPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={form.compareAtPrice}
                    onChange={(e) => setForm((prev) => ({ ...prev, compareAtPrice: e.target.value }))}
                    placeholder="300.00"
                  />
                </div>
              </div>

              <div className="admin-new-product-fields-2">
                <div className="form-group">
                  <label htmlFor="quantity" className="form-label">Inventory Quantity *</label>
                  <input
                    id="quantity"
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.quantity}
                    onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="lowStockThreshold" className="form-label">Low Stock Threshold</label>
                  <input
                    id="lowStockThreshold"
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm((prev) => ({ ...prev, lowStockThreshold: e.target.value }))}
                  />
                </div>
              </div>
            </section>
          </div>

          <section className="admin-new-product-section">
            <h2 className="admin-new-product-section-title">Categories & Image</h2>

            <div className="form-group">
              <label className="form-label">Categories *</label>
              {categories.length === 0 ? (
                <p className="form-help">No categories found. Create a category first to match storefront URL structure.</p>
              ) : (
                <div className="admin-new-product-categories">
                  {categories.map((category) => (
                    <label key={category.id} className="admin-new-product-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedCategoryIds.includes(category.id)}
                        onChange={() => handleCategoryToggle(category.id)}
                      />
                      <span>{category.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-new-product-fields-2">
              <div className="form-group">
                <label htmlFor="imageUrl" className="form-label">Primary Image URL</label>
                <input
                  id="imageUrl"
                  className="form-input"
                  value={form.imageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="imageAlt" className="form-label">Image Alt Text</label>
                <input
                  id="imageAlt"
                  className="form-input"
                  value={form.imageAlt}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageAlt: e.target.value }))}
                  placeholder="Optional alt text"
                />
              </div>
            </div>
          </section>

          <div className="modal-actions">
            <Link href="/admin/products" className="admin-button secondary">
              Cancel
            </Link>
            <button type="submit" className="admin-button primary" disabled={isSubmitting || selectedCategoryIds.length === 0}>
              {isSubmitting ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

