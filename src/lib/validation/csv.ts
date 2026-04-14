import { z } from 'zod'

/**
 * Squarespace product exports often use integer cents (e.g. 9900 = $99.00) with no decimal.
 * Values with a decimal point are treated as dollars (e.g. 99.5 → 9950 cents).
 */
export function priceStringToCents(val: string): number {
  const trimmed = (val ?? '').trim()
  if (!trimmed) {
    throw new Error('Price must be a valid positive number')
  }
  if (!trimmed.includes('.')) {
    const n = parseInt(trimmed, 10)
    if (Number.isNaN(n) || n < 0) {
      throw new Error('Price must be a valid positive number')
    }
    return n
  }
  const num = parseFloat(trimmed)
  if (Number.isNaN(num) || num < 0) {
    throw new Error('Price must be a valid positive number')
  }
  return Math.round(num * 100)
}

export const csvRowSchema = z.object({
  product_slug: z.string().min(1, 'Product slug is required'),
  product_title: z.string().min(1, 'Product title is required'),
  product_description: z.string().optional(),
  product_status: z.enum(['draft', 'published']).default('draft'),
  /** Top-level artwork area slug (e.g. paintings, prints, textiles). Use with subcategory_slug for hierarchical collections. */
  top_category_slug: z.string().optional().default('').transform((s) => (s ?? '').trim()),
  /** Sub-collection slug under top_category_slug (e.g. abstracts under paintings). */
  subcategory_slug: z.string().optional().default('').transform((s) => (s ?? '').trim()),
  category_slugs: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  image_urls: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  sku: z.string().min(1, 'SKU is required'),
  option1: z.string().optional(),
  option2: z.string().optional(),
  option3: z.string().optional(),
  currency: z.string().default('USD'),
  price: z.string().transform((val) => priceStringToCents(val)),
  compare_at_price: z.string().optional().transform((val) => {
    if (!val?.trim()) return null
    return priceStringToCents(val)
  }),
  inventory_quantity: z.string().transform(val => {
    const num = parseInt(val)
    if (isNaN(num) || num < 0) {
      throw new Error('Inventory quantity must be a valid non-negative integer')
    }
    return num
  }),
  // Additional fields for product show page
  dimensions: z.string().optional().default(''),
  medium: z.string().optional().default(''),
  year: z.string().optional().default(''),
  is_print: z.string().optional().default('false').transform(val => {
    return val === 'true' || val === '1' || val === 'yes'
  }),
  // Print options (comma-separated sizes for each type)
  print_canvas_full_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  print_canvas_scroll_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  print_canvas_no_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  print_paper_full_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  print_paper_scroll_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  print_paper_no_frame: z.string().optional().transform(val => 
    val ? val.split('|').map(s => s.trim()).filter(Boolean) : []
  ),
  // Optional Prodigi Print API mapping (per variant row)
  prodigi_sku: z.string().optional().default(''),
  prodigi_shipping_method: z
    .string()
    .optional()
    .default('')
    .transform((s) => {
      const v = s?.trim() || 'Standard'
      const allowed = ['Budget', 'Standard', 'StandardPlus', 'Express', 'Overnight'] as const
      if (!allowed.includes(v as (typeof allowed)[number])) {
        throw new Error(`prodigi_shipping_method must be one of: ${allowed.join(', ')}`)
      }
      return v as (typeof allowed)[number]
    }),
  prodigi_sizing: z
    .string()
    .optional()
    .default('')
    .transform((s) => {
      const v = s?.trim() || 'fillPrintArea'
      const allowed = ['fillPrintArea', 'fitPrintArea', 'stretchToPrintArea'] as const
      if (!allowed.includes(v as (typeof allowed)[number])) {
        throw new Error(`prodigi_sizing must be one of: ${allowed.join(', ')}`)
      }
      return v as (typeof allowed)[number]
    }),
  prodigi_attributes: z.string().optional().default('').transform((val) => {
    if (!val?.trim()) return {} as Record<string, unknown>
    try {
      const parsed = JSON.parse(val) as unknown
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {}
    } catch {
      throw new Error('prodigi_attributes must be valid JSON object')
    }
  }),
  prodigi_print_area: z.string().optional().default('').transform((s) => (s && s.trim() ? s.trim() : 'default')),
})

export type CSVRow = z.infer<typeof csvRowSchema>

export interface ImportResult {
  success: boolean
  processed: number
  created: number
  updated: number
  errors: Array<{
    row: number
    field?: string
    message: string
  }>
}
