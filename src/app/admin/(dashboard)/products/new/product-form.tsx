'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CategoryOption } from '@/lib/admin/product-category-options'
import { resolveStorefrontProductPath, type LinkedCategory } from '@/lib/storefront/product-path'
import {
  buildPrintPricePayloadFromForm,
  emptyPrintPriceFormMaps,
  type PrintPriceFormMaps,
} from '@/lib/products/print-pricing'
import {
  ADMIN_PRINT_SLOTS,
  applyPrintSizeIdChange,
  formatPrintSizeLabel,
  normalizePrintSizeCatalogForSave,
  printSizeIdsForSlot,
  type AdminPrintSlotConfig,
  type CanvasAdminPrintSlot,
  type PaperAdminPrintSlot,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import {
  derivePrintFrameOrder,
  materialHasAnyPrintSelection,
  parsePrintFrameOrder,
  sanitizePrintFrameOrder,
  emptyPrintMockupDisplaySizes,
  sanitizePrintMockupDisplaySizes,
  remapPrintMockupDisplaySizes,
  parsePrintMockupDisplaySizes,
  parsePrintMockupPlacement,
  sanitizePrintMockupPlacement,
  MOCKUP_DISPLAY_IMAGE_ASPECT,
  MOCKUP_DISPLAY_LARGEST,
  type PrintFrameKey,
  type PrintFrameOrder,
  type PrintMockupDisplaySizes,
  type PrintMockupPlacement,
} from '@/lib/products/print-options-availability'
import {
  buildPrintBundlePayloadFromForm,
  bundleFormToLegacyPrintForm,
  emptyPrintBundleFormState,
  printBundleFormFromMetadata,
  type PrintBundleFormState,
} from '@/lib/products/print-bundle'
import PrintBundleFormSection from '@/app/admin/(dashboard)/products/new/print-bundle-form-section'
import PrintSizeCatalogEditor from '@/app/admin/(dashboard)/products/new/print-size-catalog-editor'
import AdminMockupPlacementEditor from '@/components/admin/admin-mockup-placement-editor'
import ReorderableFrameList, {
  type FrameOption,
} from '@/app/admin/(dashboard)/products/new/reorderable-frame-list'
import {
  ProductFormHelpButton,
  ProductFormWalkthrough,
} from '@/app/admin/(dashboard)/products/new/product-form-walkthrough'
import {
  firstInvalidProductFormField,
  mapApiFieldToFormField,
  validateProductForm,
  type ProductFormFieldErrors,
  type ProductFormFieldKey,
} from '@/lib/admin/validate-product-form'
import { generateProductSku } from '@/lib/admin/generate-product-sku'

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
  /** USD string per size; canvas No Frame prices are derived on save. Paper Unframe uses `unframe`. */
  printPrices: PrintPriceFormMaps
  printBundle: PrintBundleFormState
  printFrameOrder: PrintFrameOrder
  /** Wall mockup size per material + frame (legacy non-bundle prints). */
  printMockupDisplaySizes: PrintMockupDisplaySizes
  /** Admin-dragged wall position for storefront mockup. */
  printMockupPlacement: PrintMockupPlacement | null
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
  printBundle: emptyPrintBundleFormState(),
  printFrameOrder: { canvas: [], paper: [] },
  printMockupDisplaySizes: emptyPrintMockupDisplaySizes(),
  printMockupPlacement: null,
}

const LEGACY_FRAME_OPTIONS: FrameOption[] = [
  { key: 'fullFrame', label: 'Full Frame' },
  { key: 'scrollFrame', label: 'Scroll Frame' },
  { key: 'noFrame', label: 'Unframed / Unframe' },
]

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
  /** Raw product metadata (edit) for print bundle hydration. */
  initialMetadata?: unknown
}

export default function ProductForm({
  categories,
  mode = 'create',
  productId,
  initialForm,
  initialCategoryIds,
  variantCount = 1,
  initialPrintSizes = [],
  initialMetadata,
}: ProductFormProps) {
  const router = useRouter()
  const isEdit = mode === 'edit'

  const [form, setForm] = useState<ProductFormState>(() => {
    const printBundle =
      initialForm?.printBundle ?? printBundleFormFromMetadata(initialMetadata)
    const legacyPrintEmpty =
      !materialHasAnyPrintSelection(initialForm?.printOptions, 'canvas') &&
      !materialHasAnyPrintSelection(initialForm?.printOptions, 'paper')
    const legacyFromBundle =
      printBundle.enabled && legacyPrintEmpty
        ? bundleFormToLegacyPrintForm(printBundle)
        : null

    const printOptions =
      legacyFromBundle?.printOptions ??
      initialForm?.printOptions ??
      initialState.printOptions
    const frameOrder =
      parsePrintFrameOrder(initialMetadata) ??
      initialForm?.printFrameOrder ??
      derivePrintFrameOrder(printOptions)
    const mockupDisplaySizes = sanitizePrintMockupDisplaySizes(
      initialForm?.printMockupDisplaySizes ??
        parsePrintMockupDisplaySizes(
          initialMetadata && typeof initialMetadata === 'object'
            ? (initialMetadata as { printMockupDisplaySizes?: unknown }).printMockupDisplaySizes
            : undefined
        ),
      printOptions
    )
    const mockupPlacement =
      initialForm?.printMockupPlacement !== undefined
        ? sanitizePrintMockupPlacement(initialForm.printMockupPlacement)
        : parsePrintMockupPlacement(
            initialMetadata && typeof initialMetadata === 'object'
              ? (initialMetadata as { printMockupPlacement?: unknown }).printMockupPlacement
              : undefined
          )

    return {
      ...initialState,
      ...initialForm,
      printOptions,
      printPrices:
        legacyFromBundle?.printPrices ??
        initialForm?.printPrices ??
        emptyPrintPriceFormMaps(),
      printBundle,
      printFrameOrder: frameOrder,
      printMockupDisplaySizes: mockupDisplaySizes,
      printMockupPlacement: mockupPlacement,
    }
  })
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(initialCategoryIds ?? [])
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ProductFormFieldErrors>({})
  const [printSizeCatalog, setPrintSizeCatalog] = useState<PrintSizeDefinition[]>(initialPrintSizes)
  const [catalogSaving, setCatalogSaving] = useState(false)
  const [catalogNotice, setCatalogNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(
    null
  )
  const [walkthroughOpen, setWalkthroughOpen] = useState(false)
  const [showPaperPrintSection, setShowPaperPrintSection] = useState(() => {
    const bundle = initialForm?.printBundle ?? printBundleFormFromMetadata(initialMetadata)
    const legacyPrintEmpty =
      !materialHasAnyPrintSelection(initialForm?.printOptions, 'canvas') &&
      !materialHasAnyPrintSelection(initialForm?.printOptions, 'paper')
    const legacyFromBundle =
      bundle.enabled && legacyPrintEmpty ? bundleFormToLegacyPrintForm(bundle) : null
    const printOptions =
      legacyFromBundle?.printOptions ?? initialForm?.printOptions ?? initialState.printOptions
    return materialHasAnyPrintSelection(printOptions, 'paper')
  })

  const handlePrintSizeCatalogChange = (
    sizes: PrintSizeDefinition[],
    rename?: { from: string; to: string }
  ) => {
    setPrintSizeCatalog(sizes)
    if (!rename?.from) return

    setForm((prev) => {
      const remapped = applyPrintSizeIdChange(prev.printOptions, prev.printPrices, rename)
      const remapBundleEdition = (edition: typeof prev.printBundle.pair) => {
        const editionRemapped = applyPrintSizeIdChange(
          edition.printOptions,
          edition.printPrices,
          rename
        )
        return {
          ...edition,
          printOptions: editionRemapped.printOptions,
          printPrices: editionRemapped.printPrices,
          mockupDisplaySizes: remapPrintMockupDisplaySizes(edition.mockupDisplaySizes, rename),
        }
      }
      return {
        ...prev,
        printOptions: remapped.printOptions,
        printPrices: remapped.printPrices,
        printMockupDisplaySizes: remapPrintMockupDisplaySizes(prev.printMockupDisplaySizes, rename),
        printBundle: prev.printBundle.enabled
          ? {
              ...prev.printBundle,
              pair: remapBundleEdition(prev.printBundle.pair),
              individual: remapBundleEdition(prev.printBundle.individual),
            }
          : prev.printBundle,
      }
    })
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
    clearFieldError('title')
    clearFieldError('slug')
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: isEdit || slugTouched ? prev.slug : slugify(value),
    }))
  }

  const handleCategoryToggle = (categoryId: string) => {
    clearFieldError('categories')
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId]
    )
  }

  const togglePrintSize = (
    material: 'canvas' | 'paper',
    slot: CanvasAdminPrintSlot | PaperAdminPrintSlot,
    size: string
  ) => {
    clearFieldError('printOptions')
    setForm((prev) => {
      const defaultUsd = prev.price.trim()

      if (material === 'canvas') {
        const canvasSlot = slot as CanvasAdminPrintSlot
        const current = prev.printOptions.canvas[canvasSlot.optionsKey]
        const adding = !current.includes(size)
        const nextList = adding ? [...current, size] : current.filter((s) => s !== size)
        const prevMap = prev.printPrices.canvas[canvasSlot.priceKey]
        const nextPriceMap = adding
          ? { ...prevMap, [size]: prevMap[size] || defaultUsd }
          : (() => {
              const { ...rest } = prevMap
              delete rest[size]
              return rest
            })()

        return {
          ...prev,
          printOptions: {
            ...prev.printOptions,
            canvas: {
              ...prev.printOptions.canvas,
              [canvasSlot.optionsKey]: uniqueSizes(nextList),
            },
          },
          printPrices: {
            ...prev.printPrices,
            canvas: {
              ...prev.printPrices.canvas,
              [canvasSlot.priceKey]: nextPriceMap,
            },
          },
          printMockupDisplaySizes: (() => {
            const frameKey = canvasSlot.optionsKey
            const currentDisplay = prev.printMockupDisplaySizes.canvas[frameKey]
            if (adding) {
              // Leave unset / image-aspect as-is; do not auto-pick a catalog size.
              return prev.printMockupDisplaySizes
            }
            if (currentDisplay === size) {
              const { [frameKey]: _removed, ...rest } = prev.printMockupDisplaySizes.canvas
              return {
                ...prev.printMockupDisplaySizes,
                canvas: rest,
              }
            }
            return prev.printMockupDisplaySizes
          })(),
        }
      }

      const paperSlot = slot as PaperAdminPrintSlot
      const current = prev.printOptions.paper[paperSlot.optionsKey]
      const adding = !current.includes(size)
      const nextList = adding ? [...current, size] : current.filter((s) => s !== size)
      const prevMap = prev.printPrices.paper[paperSlot.priceKey]
      const nextPriceMap = adding
        ? { ...prevMap, [size]: prevMap[size] || defaultUsd }
        : (() => {
            const { ...rest } = prevMap
            delete rest[size]
            return rest
          })()

      return {
        ...prev,
        printOptions: {
          ...prev.printOptions,
          paper: {
            ...prev.printOptions.paper,
            [paperSlot.optionsKey]: uniqueSizes(nextList),
          },
        },
        printPrices: {
          ...prev.printPrices,
          paper: {
            ...prev.printPrices.paper,
            [paperSlot.priceKey]: nextPriceMap,
          },
        },
        printMockupDisplaySizes: (() => {
          const frameKey = paperSlot.optionsKey
          const currentDisplay = prev.printMockupDisplaySizes.paper[frameKey]
          if (adding) {
            return prev.printMockupDisplaySizes
          }
          if (currentDisplay === size) {
            const { [frameKey]: _removed, ...rest } = prev.printMockupDisplaySizes.paper
            return {
              ...prev.printMockupDisplaySizes,
              paper: rest,
            }
          }
          return prev.printMockupDisplaySizes
        })(),
      }
    })
  }

  const setPrintPriceUsd = (
    material: 'canvas' | 'paper',
    slot: CanvasAdminPrintSlot | PaperAdminPrintSlot,
    size: string,
    value: string
  ) => {
    clearFieldError('printOptions')
    setForm((prev) => {
      if (material === 'canvas') {
        const canvasSlot = slot as CanvasAdminPrintSlot
        return {
          ...prev,
          printPrices: {
            ...prev.printPrices,
            canvas: {
              ...prev.printPrices.canvas,
              [canvasSlot.priceKey]: {
                ...prev.printPrices.canvas[canvasSlot.priceKey],
                [size]: value,
              },
            },
          },
        }
      }

      const paperSlot = slot as PaperAdminPrintSlot
      return {
        ...prev,
        printPrices: {
          ...prev.printPrices,
          paper: {
            ...prev.printPrices.paper,
            [paperSlot.priceKey]: {
              ...prev.printPrices.paper[paperSlot.priceKey],
              [size]: value,
            },
          },
        },
      }
    })
  }

  const handleGenerateSku = () => {
    clearFieldError('sku')
    setForm((prev) => ({
      ...prev,
      sku: generateProductSku({
        title: prev.title,
        slug: prev.slug,
        isPrint: prev.isPrint,
      }),
    }))
  }

  const clearFieldError = (field: ProductFormFieldKey) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const fieldClass = (field: ProductFormFieldKey, base = 'form-input') =>
    fieldErrors[field] ? `${base} form-input-invalid` : base

  const scrollToField = (field: ProductFormFieldKey) => {
    const el = document.getElementById(
      field === 'categories' ? 'product-categories' : field === 'printOptions' ? 'print-options' : field
    )
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (field !== 'categories' && field !== 'printOptions') {
      el?.focus()
    }
  }

  const FieldError = ({ field }: { field: ProductFormFieldKey }) =>
    fieldErrors[field] ? (
      <p className="form-field-error" role="alert">
        {fieldErrors[field]}
      </p>
    ) : null

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setFieldErrors({})

    const validation = validateProductForm(form, selectedCategoryIds)
    if (!validation.ok) {
      setFieldErrors(validation.errors)
      setError(validation.summary)
      const first = firstInvalidProductFormField(validation.errors)
      if (first) scrollToField(first)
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

      const printBundlePayload = form.isPrint ? buildPrintBundlePayloadFromForm(form.printBundle) : undefined

      const printOptionsPayload =
        form.isPrint && !form.printBundle.enabled
          ? {
              canvas: {
                fullFrame: uniqueSizes(form.printOptions.canvas.fullFrame),
                scrollFrame: uniqueSizes(form.printOptions.canvas.scrollFrame),
                noFrame: uniqueSizes(form.printOptions.canvas.noFrame),
              },
              paper: {
                fullFrame: uniqueSizes(form.printOptions.paper.fullFrame),
                scrollFrame: [],
                noFrame: uniqueSizes(form.printOptions.paper.noFrame),
              },
            }
          : undefined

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
          printBundle: printBundlePayload,
          printFrameOrder:
            printOptionsPayload && !printBundlePayload?.enabled
              ? sanitizePrintFrameOrder(form.printFrameOrder, printOptionsPayload)
              : undefined,
          printMockupDisplaySizes:
            printOptionsPayload && !printBundlePayload?.enabled
              ? sanitizePrintMockupDisplaySizes(form.printMockupDisplaySizes, printOptionsPayload)
              : undefined,
          printMockupPlacement: form.isPrint
            ? sanitizePrintMockupPlacement(form.printMockupPlacement)
            : null,
          categoryIds: selectedCategoryIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.fieldErrors && typeof data.fieldErrors === 'object') {
          const mapped: ProductFormFieldErrors = {}
          for (const [key, message] of Object.entries(data.fieldErrors)) {
            if (typeof message !== 'string') continue
            const formKey = mapApiFieldToFormField(key)
            if (formKey && !mapped[formKey]) mapped[formKey] = message
          }
          if (Object.keys(mapped).length > 0) {
            setFieldErrors(mapped)
            const first = firstInvalidProductFormField(mapped)
            if (first) scrollToField(first)
          }
        }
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
          <ProductFormHelpButton onClick={() => setWalkthroughOpen(true)} disabled={isSubmitting} />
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
            <section id="tour-section-details" className="admin-new-product-section">
              <h2 className="admin-new-product-section-title">Product Details</h2>

              <div className="form-group">
                <label htmlFor="title" className="form-label">
                  Title *
                </label>
                <input
                  id="title"
                  className={fieldClass('title')}
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g., Golden Horizon"
                  aria-invalid={Boolean(fieldErrors.title)}
                />
                <FieldError field="title" />
              </div>

              <div className="form-group">
                <label htmlFor="slug" className="form-label">
                  Slug *
                </label>
                <input
                  id="slug"
                  className={fieldClass('slug')}
                  value={form.slug}
                  onChange={(e) => {
                    clearFieldError('slug')
                    setSlugTouched(true)
                    setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                  }}
                  placeholder="golden-horizon"
                  aria-invalid={Boolean(fieldErrors.slug)}
                />
                <FieldError field="slug" />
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

              <div id="tour-print-toggle" className="form-group">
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

            <section id="tour-section-variant" className="admin-new-product-section">
              <h2 className="admin-new-product-section-title">Variant, Pricing, Inventory</h2>

              <div className="form-group">
                <div className="admin-sku-field-header">
                  <label htmlFor="sku" className="form-label">
                    SKU *
                  </label>
                  <button
                    type="button"
                    className="admin-sku-generate-btn"
                    onClick={handleGenerateSku}
                    disabled={isSubmitting}
                    title="Generate a unique SKU from the product title, slug, and type"
                  >
                    Generate SKU
                  </button>
                </div>
                <input
                  id="sku"
                  className={fieldClass('sku')}
                  value={form.sku}
                  onChange={(e) => {
                    clearFieldError('sku')
                    setForm((prev) => ({ ...prev, sku: e.target.value }))
                  }}
                  placeholder="e.g., KB-ORIGINAL-SUNSET-HILL-A7K2"
                  aria-invalid={Boolean(fieldErrors.sku)}
                />
                <FieldError field="sku" />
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
                    Price (USD){form.isPrint ? '' : ' *'}
                  </label>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldClass('price')}
                    value={form.price}
                    onChange={(e) => {
                      clearFieldError('price')
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }}
                    placeholder={form.isPrint ? 'Optional — set per print size below' : '250.00'}
                    aria-invalid={Boolean(fieldErrors.price)}
                  />
                  {form.isPrint ? (
                    <p className="form-help" style={{ marginTop: 6 }}>
                      Optional for print products. Leave blank when prices are set on each print size below.
                    </p>
                  ) : null}
                  <FieldError field="price" />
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
                    className={fieldClass('compareAtPrice')}
                    value={form.compareAtPrice}
                    onChange={(e) => {
                      clearFieldError('compareAtPrice')
                      setForm((prev) => ({ ...prev, compareAtPrice: e.target.value }))
                    }}
                    placeholder="300.00"
                    aria-invalid={Boolean(fieldErrors.compareAtPrice)}
                  />
                  <FieldError field="compareAtPrice" />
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
                    className={fieldClass('quantity')}
                    value={form.quantity}
                    onChange={(e) => {
                      clearFieldError('quantity')
                      setForm((prev) => ({ ...prev, quantity: e.target.value }))
                    }}
                    aria-invalid={Boolean(fieldErrors.quantity)}
                  />
                  <FieldError field="quantity" />
                </div>
                <div className="form-group">
                  <label htmlFor="lowStockThreshold" className="form-label">
                    Low Stock Threshold
                  </label>
                  <input
                    id="lowStockThreshold"
                    type="number"
                    min="0"
                    className={fieldClass('lowStockThreshold')}
                    value={form.lowStockThreshold}
                    onChange={(e) => {
                      clearFieldError('lowStockThreshold')
                      setForm((prev) => ({ ...prev, lowStockThreshold: e.target.value }))
                    }}
                    aria-invalid={Boolean(fieldErrors.lowStockThreshold)}
                  />
                  <FieldError field="lowStockThreshold" />
                </div>
              </div>
            </section>
          </div>

          <section className="admin-new-product-section">
            <h2 className="admin-new-product-section-title">Categories & Image</h2>

            {form.isPrint ? (
              <div className="form-group" id="print-options">
                <PrintSizeCatalogEditor
                  sizes={printSizeCatalog}
                  onChange={handlePrintSizeCatalogChange}
                  onSave={savePrintSizeCatalog}
                  saving={catalogSaving}
                  notice={catalogNotice}
                  disabled={isSubmitting}
                />

                <PrintBundleFormSection
                  value={form.printBundle}
                  onChange={(printBundle) => {
                    clearFieldError('printOptions')
                    setForm((prev) => {
                      const next = { ...prev, printBundle }
                      if (prev.printBundle.enabled && !printBundle.enabled) {
                        const legacy = bundleFormToLegacyPrintForm(prev.printBundle)
                        setShowPaperPrintSection(
                          materialHasAnyPrintSelection(legacy.printOptions, 'paper')
                        )
                        return {
                          ...next,
                          printOptions: legacy.printOptions,
                          printPrices: legacy.printPrices,
                        }
                      }
                      return next
                    })
                  }}
                  printSizeCatalog={printSizeCatalog}
                  defaultPriceUsd={form.price.trim()}
                  productSlug={form.slug}
                  disabled={isSubmitting}
                  validationMessage={
                    form.printBundle.enabled ? fieldErrors.printOptions : undefined
                  }
                  onUploadError={(message) => setError(message)}
                />

                {!form.printBundle.enabled ? (
                  <>
                <label className="form-label" style={{ marginTop: 20 }}>
                  Print sizes by material &amp; frame
                </label>
                <FieldError field="printOptions" />
                <p className="form-help" style={{ marginBottom: 12 }}>
                  Set prices for each size you offer. Reorder frame types to control storefront display
                  order. For each frame type, choose the wall mockup aspect: keep the image’s natural
                  ratio (default), force the largest enabled size, or lock to one catalog size.
                  Customer size selection still changes price only.
                </p>

                <div className="admin-print-bundle-allowed-frames" style={{ marginBottom: 16 }}>
                  <span className="form-label" style={{ marginBottom: 6, display: 'block' }}>
                    Frame display order (canvas)
                  </span>
                  <ReorderableFrameList
                    frames={LEGACY_FRAME_OPTIONS}
                    order={form.printFrameOrder.canvas}
                    disabled={isSubmitting}
                    onChange={(canvas) =>
                      setForm((prev) => ({
                        ...prev,
                        printFrameOrder: { ...prev.printFrameOrder, canvas },
                      }))
                    }
                  />
                </div>

                <div className="admin-new-product-print-size-grid">
                  {(['canvas', 'paper'] as const)
                    .filter(
                      (material) =>
                        material === 'canvas' ||
                        materialHasAnyPrintSelection(form.printOptions, material) ||
                        showPaperPrintSection
                    )
                    .map((material) => (
                    <div key={material} className="admin-new-product-print-size-card">
                      <h4 className="admin-new-product-print-size-title">
                        {material === 'canvas' ? 'Canvas' : 'Paper'}
                      </h4>
                      {ADMIN_PRINT_SLOTS[material].map((slot) => (
                        <div key={`${material}-${slot.slot}`} style={{ marginBottom: 10 }}>
                          <p className="form-help" style={{ marginBottom: 6 }}>
                            {slot.label}
                          </p>
                          <div className="admin-new-product-size-checkbox-list">
                            {(() => {
                              const slotChoices = printSizeIdsForSlot(
                                printSizeCatalog,
                                material,
                                slot.slot,
                                form.printOptions[material][slot.optionsKey]
                              )
                              if (slotChoices.length === 0) {
                                return (
                                  <p className="form-help">
                                    No catalog sizes apply to this section. Edit apply-to checkboxes in the catalog
                                    above.
                                  </p>
                                )
                              }
                              return slotChoices.map((sizeId) => {
                              const catalogSize = printSizeCatalog.find((s) => s.id === sizeId)
                              const sizeLabel = catalogSize
                                ? formatPrintSizeLabel(catalogSize)
                                : sizeId
                              const checked = form.printOptions[material][slot.optionsKey].some(
                                (k) => k === sizeId || k === sizeLabel
                              )
                              const priceMap =
                                material === 'canvas'
                                  ? form.printPrices.canvas[(slot as CanvasAdminPrintSlot).priceKey]
                                  : form.printPrices.paper[(slot as PaperAdminPrintSlot).priceKey]
                              return (
                                <div
                                  key={`${material}-${slot.slot}-${sizeId}`}
                                  className="admin-new-product-size-row"
                                >
                                  <label className="admin-new-product-checkbox">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => togglePrintSize(material, slot, sizeId)}
                                    />
                                    <span>{sizeLabel}</span>
                                  </label>
                                  {checked ? (
                                    <div className="admin-new-product-print-price-field">
                                      <label className="admin-new-product-print-price-label" htmlFor={`pp-${material}-${slot.slot}-${sizeId}`}>
                                        Price
                                      </label>
                                      <input
                                        id={`pp-${material}-${slot.slot}-${sizeId}`}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-input admin-new-product-print-price-input"
                                        value={
                                          priceMap[sizeId] ??
                                          Object.entries(priceMap).find(([k]) => k === sizeLabel)?.[1] ??
                                          ''
                                        }
                                        onChange={(e) =>
                                          setPrintPriceUsd(material, slot, sizeId, e.target.value)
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
                            const enabledSizes = form.printOptions[material][slot.optionsKey]
                            if (enabledSizes.length === 0) return null
                            const frameKey = slot.optionsKey as PrintFrameKey
                            const selectedDisplay =
                              form.printMockupDisplaySizes[material][frameKey] ??
                              MOCKUP_DISPLAY_IMAGE_ASPECT
                            return (
                              <div style={{ marginTop: 8 }}>
                                <label
                                  className="form-help"
                                  style={{ display: 'block', marginBottom: 4 }}
                                  htmlFor={`mockup-display-${material}-${slot.slot}`}
                                >
                                  Wall mockup display size
                                </label>
                                <select
                                  id={`mockup-display-${material}-${slot.slot}`}
                                  className="form-input"
                                  value={selectedDisplay}
                                  disabled={isSubmitting}
                                  onChange={(e) => {
                                    const nextId = e.target.value
                                    setForm((prev) => {
                                      const nextMaterial = { ...prev.printMockupDisplaySizes[material] }
                                      if (!nextId || nextId === MOCKUP_DISPLAY_IMAGE_ASPECT) {
                                        // Persist explicit image-aspect so it survives round-trips.
                                        nextMaterial[frameKey] = MOCKUP_DISPLAY_IMAGE_ASPECT
                                      } else {
                                        nextMaterial[frameKey] = nextId
                                      }
                                      return {
                                        ...prev,
                                        printMockupDisplaySizes: {
                                          ...prev.printMockupDisplaySizes,
                                          [material]: nextMaterial,
                                        },
                                      }
                                    })
                                  }}
                                >
                                  <option value={MOCKUP_DISPLAY_IMAGE_ASPECT}>
                                    Image aspect ratio (no size)
                                  </option>
                                  <option value={MOCKUP_DISPLAY_LARGEST}>
                                    Largest enabled size
                                  </option>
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
                    </div>
                  ))}
                </div>
                {form.isPrint &&
                  !materialHasAnyPrintSelection(form.printOptions, 'paper') &&
                  !showPaperPrintSection && (
                    <button
                      type="button"
                      className="admin-button secondary"
                      style={{ marginTop: 12 }}
                      onClick={() => setShowPaperPrintSection(true)}
                    >
                      Add paper sizes
                    </button>
                  )}
                  </>
                ) : (
                  <p className="form-help" style={{ marginTop: 16 }}>
                    Pair / Individual bundle is enabled. Configure sizes in the Pair and Individual tabs above.
                  </p>
                )}
              </div>
            ) : null}

            {form.isPrint ? (
              <div className="form-group" style={{ marginTop: 8 }}>
                <AdminMockupPlacementEditor
                  imageUrl={form.imageUrl}
                  value={form.printMockupPlacement}
                  disabled={isSubmitting}
                  onChange={(printMockupPlacement) =>
                    setForm((prev) => ({ ...prev, printMockupPlacement }))
                  }
                />
              </div>
            ) : null}

            <div className="form-group" id="product-categories">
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
                <div
                  className={`admin-new-product-categories${fieldErrors.categories ? ' admin-new-product-categories-invalid' : ''}`}
                >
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
              <FieldError field="categories" />
            </div>

            <div id="tour-section-image" className="admin-new-product-fields-2">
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
                {form.imageUrl.trim() ? (
                  <div className="admin-new-product-image-preview">
                    <p className="admin-new-product-image-preview-label">Current image</p>
                    <img
                      src={form.imageUrl.trim()}
                      alt={form.imageAlt.trim() || 'Product image preview'}
                      className="admin-new-product-image-preview-img"
                    />
                  </div>
                ) : null}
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

          <div id="tour-section-actions" className="modal-actions">
            <Link href="/admin/products" className="admin-button secondary">
              Cancel
            </Link>
            <ProductFormHelpButton onClick={() => setWalkthroughOpen(true)} disabled={isSubmitting} />
            <button
              type="submit"
              className="admin-button primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? submittingLabel : submitLabel}
            </button>
          </div>
        </form>
      </div>

      {walkthroughOpen ? (
        <ProductFormWalkthrough isPrint={form.isPrint} onClose={() => setWalkthroughOpen(false)} />
      ) : null}
    </div>
  )
}
