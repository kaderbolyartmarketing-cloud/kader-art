import { z } from 'zod'

export const csvRowSchema = z.object({
  product_slug: z.string().min(1, 'Product slug is required'),
  product_title: z.string().min(1, 'Product title is required'),
  product_description: z.string().optional(),
  product_status: z.enum(['draft', 'published']).default('draft'),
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
  price: z.string().transform(val => {
    const num = parseFloat(val)
    if (isNaN(num) || num < 0) {
      throw new Error('Price must be a valid positive number')
    }
    return Math.round(num * 100) // Convert to cents
  }),
  compare_at_price: z.string().optional().transform(val => {
    if (!val) return null
    const num = parseFloat(val)
    if (isNaN(num) || num < 0) {
      throw new Error('Compare at price must be a valid positive number')
    }
    return Math.round(num * 100) // Convert to cents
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
