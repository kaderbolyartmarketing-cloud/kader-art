/**
 * Single source of truth for admin “Download template” CSVs — keep in sync with `csvRowSchema`.
 */

export type CsvTemplateVariantId = 'standard' | 'hierarchy' | 'full'

export const CSV_TEMPLATE_VARIANTS: Record<
  CsvTemplateVariantId,
  { label: string; description: string; filename: string }
> = {
  standard: {
    label: 'Standard',
    description:
      'Core columns including pipe-separated category_slugs (flat slugs). Best for simple or single-path categories.',
    filename: 'products-import-template.csv',
  },
  hierarchy: {
    label: 'With top + subcategory',
    description:
      'Adds top_category_slug and subcategory_slug so each row can target a specific sub-collection (e.g. paintings + abstracts). Use when the same sub-slug exists under multiple top-level areas.',
    filename: 'products-import-template-hierarchy.csv',
  },
  full: {
    label: 'Full (incl. Prodigi)',
    description:
      'All columns including optional Prodigi print API fields. Same as hierarchy plus prodigi_* columns.',
    filename: 'products-import-template-full.csv',
  },
}

/** Column order for the “standard” template (no hierarchy or Prodigi-specific columns in the header). */
const HEADERS_STANDARD = [
  'product_slug',
  'product_title',
  'product_description',
  'product_status',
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
] as const

const HIERARCHY_INSERT = ['top_category_slug', 'subcategory_slug'] as const

const HEADERS_PRODIGI = [
  'prodigi_sku',
  'prodigi_shipping_method',
  'prodigi_sizing',
  'prodigi_attributes',
  'prodigi_print_area',
] as const

function headersForVariant(variant: CsvTemplateVariantId): string[] {
  const base: string[] = [...HEADERS_STANDARD]
  const i = base.indexOf('category_slugs')
  if (variant === 'standard') return base
  base.splice(i, 0, ...HIERARCHY_INSERT)
  if (variant === 'full') return [...base, ...HEADERS_PRODIGI]
  return base
}

/** Example rows aligned with `public/templates/products-import-template.csv` (standard). */
const EXAMPLE_ROWS_STANDARD: string[][] = [
  [
    'abstract-painting-1',
    'Abstract Expression #1',
    'A vibrant abstract painting exploring color and form',
    'published',
    'abstracts',
    '/images/abstract.jpg',
    'ABS-001',
    '',
    '',
    '',
    'USD',
    '25000',
    '30000',
    '1',
    '24 x 36 inches',
    'Oil on Canvas',
    '2024',
    'false',
    '',
    '',
    '',
    '',
    '',
    '',
  ],
  [
    'portrait-study-1',
    'Portrait Study #1',
    'A detailed portrait capturing human emotion',
    'published',
    'portraits',
    '/images/people.jpg',
    'POR-001',
    '',
    '',
    '',
    'USD',
    '18000',
    '22000',
    '1',
    '18 x 24 inches',
    'Acrylic on Canvas',
    '2024',
    'false',
    '',
    '',
    '',
    '',
    '',
    '',
  ],
  [
    'migration-series-1',
    'Migration Series #1',
    'Animals in motion across the landscape',
    'published',
    'animal-migrations',
    '/images/animal-migrations.jpg',
    'MIG-001',
    '',
    '',
    '',
    'USD',
    '32000',
    '38000',
    '1',
    '30 x 40 inches',
    'Mixed Media on Canvas',
    '2023',
    'false',
    '',
    '',
    '',
    '',
    '',
    '',
  ],
  [
    'print-landscape-1',
    'Landscape Print #1',
    'Beautiful landscape available in multiple print options',
    'published',
    'prints|landscapes',
    '/images/landscape1.jpg|/images/landscape2.jpg',
    'PRINT-001',
    '',
    '',
    '',
    'USD',
    '5000',
    '7500',
    '50',
    '16 x 20 inches',
    'Digital Print',
    '2024',
    'true',
    'Small (16x20)|Medium (24x32)|Large (36x48)',
    'Small (16x20)|Medium (24x32)',
    'Small (16x20)|Medium (24x32)|Large (36x48)',
    'Small (16x20)|Medium (24x32)',
    'Small (16x20)',
    'Small (16x20)|Medium (24x32)|Large (36x48)',
  ],
]

/** Same products as standard, with top_category_slug + subcategory_slug before category_slugs. */
function rowWithHierarchy(
  row: string[],
  top: string,
  sub: string,
  extraCategorySlugs: string
): string[] {
  const head = row.slice(0, 4)
  const tail = row.slice(5)
  return [...head, top, sub, extraCategorySlugs, ...tail]
}

const EXAMPLE_ROWS_HIERARCHY: string[][] = [
  rowWithHierarchy(EXAMPLE_ROWS_STANDARD[0], 'paintings', 'abstracts', ''),
  rowWithHierarchy(EXAMPLE_ROWS_STANDARD[1], 'paintings', 'portraits', ''),
  rowWithHierarchy(EXAMPLE_ROWS_STANDARD[2], 'paintings', 'animal-migrations', ''),
  rowWithHierarchy(EXAMPLE_ROWS_STANDARD[3], 'prints', 'landscapes', ''),
]

const EXAMPLE_ROWS_FULL: string[][] = EXAMPLE_ROWS_HIERARCHY.map((row) => [
  ...row,
  '',
  'Standard',
  'fillPrintArea',
  '',
  'default',
])

function escapeCsvCell(cell: string): string {
  if (cell.includes('"') || cell.includes(',') || cell.includes('\n') || cell.includes('\r')) {
    return `"${cell.replace(/"/g, '""')}"`
  }
  return cell
}

export function buildImportCsvTemplate(variant: CsvTemplateVariantId): string {
  const headers = headersForVariant(variant)
  const rows =
    variant === 'standard'
      ? EXAMPLE_ROWS_STANDARD
      : variant === 'hierarchy'
        ? EXAMPLE_ROWS_HIERARCHY
        : EXAMPLE_ROWS_FULL

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ]
  return `${lines.join('\n')}\n`
}
