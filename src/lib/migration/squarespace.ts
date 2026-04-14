export interface SquarespaceRow {
  [key: string]: string | undefined
}

export interface NormalizedImportRow {
  product_slug: string
  product_title: string
  product_description: string
  product_status: 'draft' | 'published'
  top_category_slug: string
  subcategory_slug: string
  category_slugs: string
  image_urls: string
  sku: string
  option1: string
  option2: string
  option3: string
  currency: string
  price: string
  compare_at_price: string
  inventory_quantity: string
  dimensions: string
  medium: string
  year: string
  is_print: string
  print_canvas_full_frame: string
  print_canvas_scroll_frame: string
  print_canvas_no_frame: string
  print_paper_full_frame: string
  print_paper_scroll_frame: string
  print_paper_no_frame: string
  prodigi_sku: string
  prodigi_shipping_method: string
  prodigi_sizing: string
  prodigi_attributes: string
  prodigi_print_area: string
}

const OPTION_VALUE_KEYS = [
  'Option Value 1',
  'Option Value 2',
  'Option Value 3',
] as const

export const normalizedImportHeaders: Array<keyof NormalizedImportRow> = [
  'product_slug',
  'product_title',
  'product_description',
  'product_status',
  'top_category_slug',
  'subcategory_slug',
  'category_slugs',
  'image_urls',
  'sku',
  'option1',
  'option2',
  'option3',
  'currency',
  'price',
  'compare_at_price',
  'inventory_quantity',
  'dimensions',
  'medium',
  'year',
  'is_print',
  'print_canvas_full_frame',
  'print_canvas_scroll_frame',
  'print_canvas_no_frame',
  'print_paper_full_frame',
  'print_paper_scroll_frame',
  'print_paper_no_frame',
  'prodigi_sku',
  'prodigi_shipping_method',
  'prodigi_sizing',
  'prodigi_attributes',
  'prodigi_print_area',
]

function val(row: SquarespaceRow, key: string): string {
  return (row[key] || '').trim()
}

function boolFromYesNo(input: string): boolean {
  return /^yes$/i.test(input.trim())
}

function stripHtml(input: string): string {
  return input.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function slugFromCategoryPath(value: string): string {
  return value
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9/-]/g, '-')
    .replace(/\//g, '-')
    .replace(/-+/g, '-')
}

function splitCategories(raw: string): string[] {
  return raw
    .split(',')
    .map((v) => slugFromCategoryPath(v))
    .filter(Boolean)
}

function splitHostedImageUrls(raw: string): string[] {
  return raw
    .split(/\s+/)
    .map((v) => v.trim())
    .filter((v) => /^https?:\/\//i.test(v))
}

function extractDimensions(text: string): string {
  const m = text.match(/(?:size|dimensions)\s*:\s*([^.;\n]+?)(?=\s+medium\s*:|$)/i)
  return m?.[1]?.trim() || ''
}

function extractMedium(text: string): string {
  const m = text.match(/medium\s*:\s*([^.;\n]+)/i)
  return m?.[1]?.trim() || ''
}

function extractYear(title: string, description: string): string {
  const m = `${title} ${description}`.match(/\b(19|20)\d{2}\b/)
  return m?.[0] || ''
}

function isContinuationRow(row: SquarespaceRow): boolean {
  return !val(row, 'Product URL') && !val(row, 'Title') && !!val(row, 'SKU')
}

function deriveStatus(visible: string): 'draft' | 'published' {
  return boolFromYesNo(visible) ? 'published' : 'draft'
}

function deriveIsPrint(title: string, categories: string[], description: string): string {
  const haystack = `${title} ${description}`.toLowerCase()
  const printFromText = haystack.includes('print')
  const printFromCategory = categories.some((c) => c.includes('print'))
  return printFromText || printFromCategory ? 'true' : 'false'
}

function derivePrice(row: SquarespaceRow): string {
  const onSale = boolFromYesNo(val(row, 'On Sale'))
  const salePrice = val(row, 'Sale Price')
  if (onSale && salePrice && Number(salePrice) > 0) return salePrice
  return val(row, 'Price') || '0'
}

function buildOptionValues(row: SquarespaceRow): [string, string, string] {
  return OPTION_VALUE_KEYS.map((k) => val(row, k)) as [string, string, string]
}

export function transformSquarespaceRows(rows: SquarespaceRow[]): NormalizedImportRow[] {
  const output: NormalizedImportRow[] = []
  let context: {
    product_slug: string
    product_title: string
    product_description: string
    product_status: 'draft' | 'published'
    top_category_slug: string
    subcategory_slug: string
    category_slugs: string
    image_urls: string
    dimensions: string
    medium: string
    year: string
    is_print: string
  } | null = null

  for (const row of rows) {
    const continuation = isContinuationRow(row)

    if (!continuation) {
      const title = val(row, 'Title')
      const description = stripHtml(val(row, 'Description'))
      const categories = splitCategories(val(row, 'Categories'))
      const imageUrls = splitHostedImageUrls(val(row, 'Hosted Image URLs'))

      context = {
        product_slug: val(row, 'Product URL'),
        product_title: title,
        product_description: description,
        product_status: deriveStatus(val(row, 'Visible')),
        top_category_slug: '',
        subcategory_slug: '',
        category_slugs: categories.join('|'),
        image_urls: imageUrls.join('|'),
        dimensions: extractDimensions(description),
        medium: extractMedium(description),
        year: extractYear(title, description),
        is_print: deriveIsPrint(title, categories, description),
      }
    }

    if (!context) continue

    const sku = val(row, 'SKU')
    if (!sku) continue

    const [option1, option2, option3] = buildOptionValues(row)
    output.push({
      ...context,
      sku,
      option1,
      option2,
      option3,
      currency: 'USD',
      price: derivePrice(row),
      compare_at_price: '',
      inventory_quantity: val(row, 'Stock') || '0',
      print_canvas_full_frame: '',
      print_canvas_scroll_frame: '',
      print_canvas_no_frame: '',
      print_paper_full_frame: '',
      print_paper_scroll_frame: '',
      print_paper_no_frame: '',
      prodigi_sku: '',
      prodigi_shipping_method: '',
      prodigi_sizing: '',
      prodigi_attributes: '',
      prodigi_print_area: '',
    })
  }

  return output
}

export function injectImageUrlsFromLookup(
  rows: NormalizedImportRow[],
  byProductSlug: Record<string, string[]>
): NormalizedImportRow[] {
  return rows.map((row) => {
    if (row.image_urls) return row
    const urls = byProductSlug[row.product_slug] || []
    if (urls.length === 0) return row
    return {
      ...row,
      image_urls: urls.join('|'),
    }
  })
}

