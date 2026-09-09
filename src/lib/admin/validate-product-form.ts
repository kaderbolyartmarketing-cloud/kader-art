import type { ZodIssue } from 'zod'
import {
  validatePrintPriceFormMaps,
  type PrintPriceFormMaps,
} from '@/lib/products/print-pricing'
import { validatePrintBundleForm, buildPrintBundlePayloadFromForm } from '@/lib/products/print-bundle'
import {
  buildOriginalBundlePayloadFromForm,
  validateOriginalBundleForm,
} from '@/lib/products/original-bundle'
import { parseOptionalPriceUsd, validateProductPricing } from '@/lib/admin/product-price-rules'
import type { ProductFormState } from '@/app/admin/(dashboard)/products/new/product-form'

export type ProductFormFieldKey =
  | 'title'
  | 'slug'
  | 'sku'
  | 'price'
  | 'quantity'
  | 'lowStockThreshold'
  | 'compareAtPrice'
  | 'categories'
  | 'printOptions'
  | 'originalBundle'

export type ProductFormFieldErrors = Partial<Record<ProductFormFieldKey, string>>

export type ProductFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ProductFormFieldErrors; summary: string }

const SLUG_PATTERN = /^[a-z0-9-]+$/

function parseUsd(raw: string): number | null {
  return parseOptionalPriceUsd(raw)
}

function parseIntField(raw: string): number | null {
  const t = String(raw ?? '').trim()
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null
  return n
}

function uniqueSizes(values: string[]) {
  return Array.from(new Set(values.map((v) => String(v || '').trim()).filter(Boolean)))
}

export function validateProductForm(
  form: ProductFormState,
  categoryIds: string[]
): ProductFormValidationResult {
  const errors: ProductFormFieldErrors = {}

  const title = form.title.trim()
  if (!title) {
    errors.title = 'Title is required.'
  }

  const slug = form.slug.trim()
  if (!slug) {
    errors.slug = 'Slug is required.'
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens.'
  }

  const sku = form.sku.trim()
  if (!sku) {
    errors.sku = 'SKU is required.'
  }

  const priceUsd = parseUsd(form.price)
  const printBundlePayload =
    form.isPrint && form.printBundle?.enabled
      ? buildPrintBundlePayloadFromForm(form.printBundle)
      : null
  const originalBundlePayload =
    !form.isPrint && form.originalBundle?.enabled
      ? buildOriginalBundlePayloadFromForm(form.originalBundle)
      : null
  const pricingCheck = validateProductPricing({
    isPrint: form.isPrint,
    priceUsd,
    printOptions: form.isPrint ? form.printOptions : undefined,
    printBundle: printBundlePayload,
    originalBundle: originalBundlePayload,
  })
  if (!pricingCheck.ok) {
    errors[pricingCheck.field] = pricingCheck.message
  }

  const quantityRaw = String(form.quantity ?? '').trim()
  if (!quantityRaw) {
    errors.quantity = 'Inventory quantity is required.'
  } else {
    const quantity = parseIntField(form.quantity)
    if (quantity == null) {
      errors.quantity = 'Inventory quantity must be a whole number.'
    } else if (quantity < 0) {
      errors.quantity = 'Inventory quantity cannot be negative.'
    }
  }

  const thresholdRaw = String(form.lowStockThreshold ?? '').trim()
  if (thresholdRaw) {
    const threshold = parseIntField(form.lowStockThreshold)
    if (threshold == null) {
      errors.lowStockThreshold = 'Low stock threshold must be a whole number.'
    } else if (threshold < 0) {
      errors.lowStockThreshold = 'Low stock threshold cannot be negative.'
    }
  }

  const compareRaw = String(form.compareAtPrice ?? '').trim()
  if (compareRaw) {
    const compareAt = parseUsd(form.compareAtPrice)
    if (compareAt == null) {
      errors.compareAtPrice = 'Compare at price must be a valid amount.'
    } else if (compareAt < 0) {
      errors.compareAtPrice = 'Compare at price cannot be negative.'
    }
  }

  if (categoryIds.length === 0) {
    errors.categories = 'Please select at least one category.'
  }

  if (form.isPrint) {
    if (form.printBundle?.enabled) {
      const bundleCheck = validatePrintBundleForm(form.printBundle)
      if (!bundleCheck.ok) {
        errors.printOptions = bundleCheck.message
      }
    } else {
    const printOptionsCheck = {
      canvas: {
        fullFrame: uniqueSizes(form.printOptions.canvas.fullFrame),
        scrollFrame: uniqueSizes(form.printOptions.canvas.scrollFrame),
        noFrame: uniqueSizes(form.printOptions.canvas.noFrame),
      },
      paper: {
        fullFrame: uniqueSizes(form.printOptions.paper.fullFrame),
        noFrame: uniqueSizes(form.printOptions.paper.noFrame),
      },
    }

    const hasAnySize =
      printOptionsCheck.canvas.fullFrame.length +
        printOptionsCheck.canvas.scrollFrame.length +
        printOptionsCheck.canvas.noFrame.length +
        printOptionsCheck.paper.fullFrame.length +
        printOptionsCheck.paper.noFrame.length >
      0

    if (hasAnySize) {
      const vr = validatePrintPriceFormMaps(printOptionsCheck, form.printPrices as PrintPriceFormMaps)
      if (!vr.ok) {
        errors.printOptions = vr.message
      }
    }
    }
  } else if (form.originalBundle?.enabled) {
    const bundleCheck = validateOriginalBundleForm(form.originalBundle)
    if (!bundleCheck.ok) {
      errors.originalBundle = bundleCheck.message
    }
  }

  const keys = Object.keys(errors) as ProductFormFieldKey[]
  if (keys.length === 0) {
    return { ok: true }
  }

  const first = errors[keys[0]]
  return {
    ok: false,
    errors,
    summary: first ?? 'Please fix the highlighted fields.',
  }
}

export function firstInvalidProductFormField(
  errors: ProductFormFieldErrors
): ProductFormFieldKey | null {
  const order: ProductFormFieldKey[] = [
    'title',
    'slug',
    'sku',
    'price',
    'quantity',
    'lowStockThreshold',
    'compareAtPrice',
    'categories',
    'printOptions',
    'originalBundle',
  ]
  return order.find((key) => errors[key]) ?? null
}

/** Map API / Zod field names to form field keys. */
export function mapApiFieldToFormField(field: string): ProductFormFieldKey | null {
  const map: Record<string, ProductFormFieldKey> = {
    title: 'title',
    slug: 'slug',
    sku: 'sku',
    price: 'price',
    quantity: 'quantity',
    lowStockThreshold: 'lowStockThreshold',
    compareAtPrice: 'compareAtPrice',
    categoryIds: 'categories',
    printOptions: 'printOptions',
    printPrices: 'printOptions',
    originalBundle: 'originalBundle',
  }
  return map[field] ?? null
}

/** First Zod issue per top-level field (for API error responses). */
export function zodIssuesToFieldErrors(issues: ZodIssue[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !fieldErrors[key]) {
      fieldErrors[key] = issue.message
    }
  }
  return fieldErrors
}
