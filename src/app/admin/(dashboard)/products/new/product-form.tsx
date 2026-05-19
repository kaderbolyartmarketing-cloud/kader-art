'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CategoryOption } from '@/lib/admin/product-category-options'
import { resolveStorefrontProductPath, type LinkedCategory } from '@/lib/storefront/product-path'
import {
  buildPrintPricePayloadFromForm,
  emptyPrintPriceFormMaps,
  validatePrintPriceFormMaps,
  type PrintPriceFormMaps,
} from '@/lib/products/print-pricing'
import {
  applyPrintSizeLabelChange,
  collectPrintSizeLabelsFromForm,
  mergePrintSizeCatalog,
  normalizePrintSizeCatalogForSave,
  printSizeLabels,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import PrintSizeCatalogEditor from '@/app/admin/(dashboard)/products/new/print-size-catalog-editor'

export type { CategoryOption } from '@/lib/admin/product-category-options'

export interface ProductFormState {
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
  printOptions: {
    canvas: {
      fullFrame: string[]
      scrollFrame: string[]
      noFrame: string[]
    }
    paper: {
      fullFrame: string[]
      scrollFrame: string[]
      noFrame: string[]
    }
  }
  /** USD string per size for Full Frame / Scroll Frame only; No Frame prices are derived on save. */
  printPrices: PrintPriceFormMaps
}

const initialState: ProductFormState = {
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
  printOptions: {
    canvas: { fullFrame: [], scrollFrame: [], noFrame: [] },
    paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
  },
  printPrices: emptyPrintPriceFormMaps(),
}

function uniqueSizes(values: string[]) {
  return Array.from(
    new Set(
      values
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  )
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export interface ProductFormProps {
  categories: CategoryOption[]
  mode?: 'create' | 'edit'
  productId?: string
  initialForm?: ProductFormState
  initialCategoryIds?: string[]
  variantCount?: number
  initialPrintSizes?: PrintSizeDefinition[]
}

export default function ProductForm({
  categories,
  mode = 'create',
  productId,
  initialForm,
  initialCategoryIds,
  variantCount = 1,
  initialPrintSizes = [],
}: ProductFormProps) {
  const router = useRouter()
  const isEdit = mode === 'edit'

  const [form, setForm] = useState<ProductFormState>(() => ({
    ...initialState,
    ...initialForm,
    printOptions: initialForm?.printOptions ?? initialState.printOptions,
    printPrices: initialForm?.printPrices ?? emptyPrintPriceFormMaps(),
  }))
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(initialCategoryIds ?? [])
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [error, setError] = useState('')
  const [printSizeCatalog, setPrintSizeCatalog] = useState<PrintSizeDefinition[]>(initialPrintSizes)
  const [catalogSaving, setCatalogSaving] = useState(false)
  const [catalogNotice, setCatalogNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(
    null
  )

  const printSizeChoices = useMemo(() => {
    const merged = mergePrintSizeCatalog(
      printSizeCatalog,
      collectPrintSizeLabelsFromForm(form.printOptions)
    )
    return printSizeLabels(merged)
  }, [printSizeCatalog, form.printOptions])

  const handlePrintSizeCatalogChange = (
    sizes: PrintSizeDefinition[],
    rename?: { from: string; to: string }
  ) => {
    setPrintSizeCatalog(sizes)
    if (rename?.from) {
      setForm((prev) => {
        const { printOptions, printPrices } = applyPrintSizeLabelChange(
          prev.printOptions,
          prev.printPrices,
          rename
        )
        return { ...prev, printOptions, printPrices }
      })
    }
  }

  const savePrintSizeCatalog = async () => {
    setCatalogSaving(true)
    setCatalogNotice(null)
    try {
      const payload = normalizePrintSizeCatalogForSave(printSizeCatalog)
      const res = await fetch('/api/admin/print-sizes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sizes: payload }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCatalogNotice({
          type: 'warn',
          text: typeof data.error === 'string' ? data.error : 'Could not save size catalog',
        })
        return
      }
      if (Array.isArray(data.sizes)) {
        setPrintSizeCatalog(data.sizes as PrintSizeDefinition[])
      }
      setCatalogNotice({ type: 'ok', text: 'Print size catalog saved.' })
    } catch {
      setCatalogNotice({ type: 'warn', text: 'Network error while saving catalog.' })
    } finally {
      setCatalogSaving(false)
    }
  }

  const groupedCategories = useMemo(() => {
    const roots = categories
      .filter((c) => !c.parent_id)
      .sort((a, b) => a.name.localeCompare(b.name))
    const byParent = new Map<string, CategoryOption[]>()
    for (const c of categories) {
      if (!c.parent_id) continue
      const list = byParent.get(c.parent_id) ?? []
      list.push(c)
      byParent.set(c.parent_id, list)
    }
    for (const list of byParent.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return { roots, byParent }
  }, [categories])

  /** True when the catalog includes child rows (parent_id set). Otherwise the UI shows only top-level checkboxes. */
  const hasSubcollectionsInCatalog = useMemo(
    () => categories.some((c) => c.parent_id),
    [categories]
  )

  const storefrontPreview = useMemo(() => {
    const selected = categories.filter((c) => selectedCategoryIds.includes(c.id))
    const linked: LinkedCategory[] = selected.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      parent_id: c.parent_id,
      parent: c.parent,
    }))
    return resolveStorefrontProductPath(form.slug || 'your-product-slug', linked)
  }, [categories, selectedCategoryIds, form.slug])

  const handleTitleChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: isEdit || slugTouched ? prev.slug : slugify(value),
    }))
  }

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId]
    )
  }

  const togglePrintSize = (
    material: 'canvas' | 'paper',
    frameType: 'fullFrame' | 'scrollFrame',
    size: string
  ) => {
    setForm((prev) => {
      const current = prev.printOptions[material][frameType]
      const adding = !current.includes(size)
      const nextList = adding ? [...current, size] : current.filter((s) => s !== size)
      const defaultUsd = prev.price.trim()

      let nextPrintPrices = prev.printPrices
      if (adding) {
        const prevMap = prev.printPrices[material][frameType]
        nextPrintPrices = {
          ...prev.printPrices,
          [material]: {
            ...prev.printPrices[material],
            [frameType]: {
              ...prevMap,
              [size]: prevMap[size] || defaultUsd,
            },
          },
        }
      } else {
        const { ...restMap } = prev.printPrices[material][frameType]
        delete restMap[size]
        nextPrintPrices = {
          ...prev.printPrices,
          [material]: {
            ...prev.printPrices[material],
            [frameType]: restMap,
          },
        }
      }

      return {
        ...prev,
        printOptions: {
          ...prev.printOptions,
          [material]: {
            ...prev.printOptions[material],
            [frameType]: uniqueSizes(nextList),
          },
        },
        printPrices: nextPrintPrices,
      }
    })
  }

  const setPrintPriceUsd = (
    material: 'canvas' | 'paper',
    frameType: 'fullFrame' | 'scrollFrame',
    size: string,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      printPrices: {
        ...prev.printPrices,
        [material]: {
          ...prev.printPrices[material],
          [frameType]: {
            ...prev.printPrices[material][frameType],
            [size]: value,
          },
        },
      },
    }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (selectedCategoryIds.length === 0) {
      setError('Please select at least one category.')
      return
    }

    if (isEdit && !productId) {
      setError('Missing product id.')
      return
    }

    setIsSubmitting(true)

    try {
      const url = isEdit ? `/api/admin/products/${productId}` : '/api/admin/products/create'
      const method = isEdit ? 'PATCH' : 'POST'

      const printOptionsPayload = form.isPrint
        ? {
            canvas: {
              fullFrame: uniqueSizes(form.printOptions.canvas.fullFrame),
              scrollFrame: uniqueSizes(form.printOptions.canvas.scrollFrame),
              noFrame: uniqueSizes([
                ...form.printOptions.canvas.fullFrame,
                ...form.printOptions.canvas.scrollFrame,
              ]),
            },
            paper: {
              fullFrame: uniqueSizes(form.printOptions.paper.fullFrame),
              scrollFrame: uniqueSizes(form.printOptions.paper.scrollFrame),
              noFrame: uniqueSizes([
                ...form.printOptions.paper.fullFrame,
                ...form.printOptions.paper.scrollFrame,
              ]),
            },
          }
        : undefined

      if (form.isPrint && printOptionsPayload) {
        const checkOpts = {
          canvas: {
            fullFrame: printOptionsPayload.canvas.fullFrame,
            scrollFrame: printOptionsPayload.canvas.scrollFrame,
          },
          paper: {
            fullFrame: printOptionsPayload.paper.fullFrame,
            scrollFrame: printOptionsPayload.paper.scrollFrame,
          },
        }
        const vr = validatePrintPriceFormMaps(checkOpts, form.printPrices)
        if (!vr.ok) {
          setError(vr.message)
          setIsSubmitting(false)
          return
        }
      }

      const printPricesPayload =
        form.isPrint && printOptionsPayload
          ? buildPrintPricePayloadFromForm(printOptionsPayload, form.printPrices)
          : undefined

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,
          printOptions: printOptionsPayload,
          printPrices: printPricesPayload,
          categoryIds: selectedCategoryIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || (isEdit ? 'Failed to update product' : 'Failed to create product'))
      }

      router.push('/admin/products')
      router.refresh()
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : isEdit
            ? 'Failed to update product'
            : 'Failed to create product'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImageUpload = async (file: File) => {
    if (!form.slug) {
      setError('Set a product slug before uploading an image.')
      return
    }

    setError('')
    setIsUploadingImage(true)
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('slug', form.slug)

      const response = await fetch('/api/admin/uploads/product-image', {
        method: 'POST',
        body,
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Image upload failed')
      }

      setForm((prev) => ({
        ...prev,
        imageUrl: data.imageUrl || prev.imageUrl,
      }))
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Image upload failed')
    } finally {
      setIsUploadingImage(false)
    }
  }

  const headingTitle = isEdit ? 'Edit Product' : 'Add Product'
  const headingSubtitle = isEdit
    ? 'Update product details, pricing, and categories.'
    : 'Create one product with pricing, inventory, and category mapping.'
  const submitLabel = isEdit ? 'Save changes' : 'Create Product'
  const submittingLabel = isEdit ? 'Saving...' : 'Creating...'

  return (
    <div className="admin-products">
      <div className="admin-products-header">
        <div className="admin-products-title-section">
          <h1 className="admin-products-title">{headingTitle}</h1>
          <p className="admin-products-subtitle">{headingSubtitle}</p>
        </div>
        <div className="admin-products-actions">
          <Link href="/admin/products" className="admin-button secondary">
            Cancel
          </Link>
          {isEdit && form.slug ? (
            <Link href={storefrontPreview} target="_blank" rel="noreferrer" className="admin-button secondary">
              View on storefront
            </Link>
          ) : null}
        </div>
      </div>

      <div className="admin-products-list">
        <form onSubmit={handleSubmit} className="admin-new-product-form">
          {error && <p className="admin-new-product-error">{error}</p>}

          {isEdit && variantCount > 1 ? (
            <p className="form-help admin-new-product-variant-note">
              This product has {variantCount} variants in the database. This form edits the first variant (oldest by
              creation date), which matches the SKU and price shown on the admin product list.
            </p>
          ) : null}

          <div className="admin-new-product-grid">
            <section className="admin-new-product-section">
              <h2 className="admin-new-product-section-title">Product Details</h2>

              <div className="form-group">
                <label htmlFor="title" className="form-label">
                  Title *
                </label>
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
                <label htmlFor="slug" className="form-label">
                  Slug *
                </label>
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
                <p className="form-help">
                  URL preview: <code>{storefrontPreview}</code>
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
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Short product description"
                />
              </div>

              <div className="admin-new-product-fields-2">
                <div className="form-group">
                  <label htmlFor="status" className="form-label">
                    Status *
                  </label>
                  <select
                    id="status"
                    className="form-input"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, status: e.target.value as 'draft' | 'published' }))
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="brand" className="form-label">
                    Brand
                  </label>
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
                  <label htmlFor="dimensions" className="form-label">
                    Dimensions
                  </label>
                  <input
                    id="dimensions"
                    className="form-input"
                    value={form.dimensions}
                    onChange={(e) => setForm((prev) => ({ ...prev, dimensions: e.target.value }))}
                    placeholder="e.g., 24 x 36 inches"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="medium" className="form-label">
                    Medium
                  </label>
                  <input
                    id="medium"
                    className="form-input"
                    value={form.medium}
                    onChange={(e) => setForm((prev) => ({ ...prev, medium: e.target.value }))}
                    placeholder="e.g., Oil on canvas"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="year" className="form-label">
                    Year
                  </label>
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
                <label htmlFor="sku" className="form-label">
                  SKU *
                </label>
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
                  <label htmlFor="option1" className="form-label">
                    Option 1
                  </label>
                  <input
                    id="option1"
                    className="form-input"
                    value={form.option1}
                    onChange={(e) => setForm((prev) => ({ ...prev, option1: e.target.value }))}
                    placeholder="e.g., Size"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="option2" className="form-label">
                    Option 2
                  </label>
                  <input
                    id="option2"
                    className="form-input"
                    value={form.option2}
                    onChange={(e) => setForm((prev) => ({ ...prev, option2: e.target.value }))}
                    placeholder="e.g., Frame"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="option3" className="form-label">
                    Option 3
                  </label>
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
                  <label htmlFor="price" className="form-label">
                    Price (USD) *
                  </label>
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
                  <label htmlFor="compareAtPrice" className="form-label">
                    Compare At Price (USD)
                  </label>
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
                  <label htmlFor="quantity" className="form-label">
                    Inventory Quantity *
                  </label>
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
                  <label htmlFor="lowStockThreshold" className="form-label">
                    Low Stock Threshold
                  </label>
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

            {form.isPrint ? (
              <div className="form-group">
                <PrintSizeCatalogEditor
                  sizes={printSizeCatalog}
                  onChange={handlePrintSizeCatalogChange}
                  onSave={savePrintSizeCatalog}
                  saving={catalogSaving}
                  notice={catalogNotice}
                  disabled={isSubmitting}
                />

                <label className="form-label" style={{ marginTop: 20 }}>
                  Print sizes by material &amp; frame
                </label>
                <p className="form-help" style={{ marginBottom: 12 }}>
                  Select available sizes per material/frame and set a <strong>price (USD)</strong> for each enabled
                  size. <strong>No Frame</strong> uses the same size list (combined from Full Frame and Scroll Frame);
                  storefront pricing uses the Full Frame price when both exist, otherwise the Scroll Frame price.
                </p>
                <div className="admin-new-product-print-size-grid">
                  {(['canvas', 'paper'] as const).map((material) => (
                    <div key={material} className="admin-new-product-print-size-card">
                      <h4 className="admin-new-product-print-size-title">
                        {material === 'canvas' ? 'Canvas' : 'Paper'}
                      </h4>
                      {(['fullFrame', 'scrollFrame'] as const).map((frameType) => (
                        <div key={frameType} style={{ marginBottom: 10 }}>
                          <p className="form-help" style={{ marginBottom: 6 }}>
                            {frameType === 'fullFrame' ? 'Full Frame' : 'Scroll Frame'}
                          </p>
                          <div className="admin-new-product-size-checkbox-list">
                            {printSizeChoices.length === 0 ? (
                              <p className="form-help">Add print sizes in the catalog above, then save the catalog.</p>
                            ) : null}
                            {printSizeChoices.map((size) => {
                              const checked = form.printOptions[material][frameType].includes(size)
                              return (
                                <div
                                  key={`${material}-${frameType}-${size}`}
                                  className="admin-new-product-size-row"
                                >
                                  <label className="admin-new-product-checkbox">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => togglePrintSize(material, frameType, size)}
                                    />
                                    <span>{size}</span>
                                  </label>
                                  {checked ? (
                                    <div className="admin-new-product-print-price-field">
                                      <label className="admin-new-product-print-price-label" htmlFor={`pp-${material}-${frameType}-${size}`}>
                                        Price
                                      </label>
                                      <input
                                        id={`pp-${material}-${frameType}-${size}`}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-input admin-new-product-print-price-input"
                                        value={form.printPrices[material][frameType][size] ?? ''}
                                        onChange={(e) =>
                                          setPrintPriceUsd(material, frameType, size, e.target.value)
                                        }
                                        placeholder="0.00"
                                      />
                                    </div>
                                  ) : null}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                      <p className="form-help">
                        No Frame sizes: {uniqueSizes([
                          ...form.printOptions[material].fullFrame,
                          ...form.printOptions[material].scrollFrame,
                        ]).join(', ') || 'None selected yet'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="form-group">
              <label className="form-label">Categories *</label>
              {categories.length > 0 && !hasSubcollectionsInCatalog ? (
                <p className="form-help" style={{ marginBottom: 10 }}>
                  Sub-collections (grouped under Paintings, Prints, Textiles) are not in your database yet, so only
                  top-level categories are listed. Apply{' '}
                  <code>015_category_hierarchy.sql</code> from your repo in the Supabase SQL editor (or add child rows
                  with <code>parent_id</code> pointing at a top-level category), then refresh this page.
                </p>
              ) : null}
              {categories.length === 0 ? (
                <p className="form-help">
                  No categories found. Create a category first to match storefront URL structure.
                </p>
              ) : (
                <div className="admin-new-product-categories">
                  {groupedCategories.roots.map((root) => {
                    const kids = groupedCategories.byParent.get(root.id) ?? []
                    if (kids.length === 0) {
                      return (
                        <label key={root.id} className="admin-new-product-checkbox">
                          <input
                            type="checkbox"
                            checked={selectedCategoryIds.includes(root.id)}
                            onChange={() => handleCategoryToggle(root.id)}
                          />
                          <span>{root.name}</span>
                        </label>
                      )
                    }
                    return (
                      <div key={root.id} className="admin-new-product-category-group">
                        <p className="admin-new-product-category-group-title">{root.name}</p>
                        <label className="admin-new-product-checkbox admin-new-product-checkbox-sub">
                          <input
                            type="checkbox"
                            checked={selectedCategoryIds.includes(root.id)}
                            onChange={() => handleCategoryToggle(root.id)}
                          />
                          <span>
                            All {root.name.toLowerCase()}{' '}
                            <span className="admin-new-product-category-hint">(2-part URL, no sub-collection)</span>
                          </span>
                        </label>
                        {kids.map((child) => (
                          <label key={child.id} className="admin-new-product-checkbox admin-new-product-checkbox-sub">
                            <input
                              type="checkbox"
                              checked={selectedCategoryIds.includes(child.id)}
                              onChange={() => handleCategoryToggle(child.id)}
                            />
                            <span>
                              {child.parent ? `${child.parent.name} › ${child.name}` : child.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="admin-new-product-fields-2">
              <div className="form-group">
                <label htmlFor="imageUrl" className="form-label">
                  Primary Image URL
                </label>
                <input
                  id="imageUrl"
                  className="form-input"
                  value={form.imageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://..."
                />
                <p className="form-help">Paste an external URL or upload a file below.</p>
                <input
                  type="file"
                  accept="image/*"
                  className="form-input"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0]
                    if (selectedFile) {
                      void handleImageUpload(selectedFile)
                    }
                  }}
                  disabled={isUploadingImage}
                />
                {isUploadingImage && <p className="form-help">Uploading image...</p>}
              </div>
              <div className="form-group">
                <label htmlFor="imageAlt" className="form-label">
                  Image Alt Text
                </label>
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
            <button
              type="submit"
              className="admin-button primary"
              disabled={isSubmitting || selectedCategoryIds.length === 0}
            >
              {isSubmitting ? submittingLabel : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
