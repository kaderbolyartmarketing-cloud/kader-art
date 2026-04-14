import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'
import { normalizeCategoryOptions } from '@/lib/admin/product-category-options'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import ProductForm, { type ProductFormState } from '@/app/admin/(dashboard)/products/new/product-form'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'

export const dynamic = 'force-dynamic'

interface VariantRow {
  id: string
  sku: string
  option1: string | null
  option2: string | null
  option3: string | null
  created_at: string
  prices: { amount_cents: number; compare_at_cents: number | null }[] | null
  /** PostgREST may return one object or a single-element array for 1:1 `inventory`. */
  inventory: unknown
}

interface ProductRow {
  id: string
  slug: string
  title: string
  description: string | null
  status: string
  brand: string | null
  dimensions: string | null
  medium: string | null
  year: string | null
  is_print: boolean | null
  product_categories: { category_id: string }[] | null
  product_images: { file_path: string; alt: string | null; sort_order: number | null }[] | null
  variants: VariantRow[] | null
}

function centsToUsdString(cents: number | null | undefined): string {
  if (cents == null || Number.isNaN(cents)) return ''
  return (cents / 100).toFixed(2)
}

function buildInitialForm(product: ProductRow): ProductFormState {
  const images = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )
  const primaryImage = images[0]

  const variants = [...(product.variants || [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const primaryVariant = variants[0]
  const priceRow = primaryVariant?.prices?.[0]
  const invRow = getVariantInventory(primaryVariant?.inventory)

  return {
    title: product.title || '',
    slug: product.slug || '',
    description: product.description ?? '',
    status: product.status === 'published' ? 'published' : 'draft',
    brand: product.brand ?? '',
    dimensions: product.dimensions ?? '',
    medium: product.medium ?? '',
    year: product.year ?? '',
    isPrint: !!product.is_print,
    sku: primaryVariant?.sku ?? '',
    option1: primaryVariant?.option1 ?? '',
    option2: primaryVariant?.option2 ?? '',
    option3: primaryVariant?.option3 ?? '',
    price: priceRow ? centsToUsdString(priceRow.amount_cents) : '',
    compareAtPrice: centsToUsdString(priceRow?.compare_at_cents ?? null),
    quantity: invRow ? String(invRow.quantity) : '0',
    lowStockThreshold: invRow?.low_stock_threshold != null ? String(invRow.low_stock_threshold) : '5',
    imageUrl: primaryImage?.file_path ?? '',
    imageAlt: primaryImage?.alt ?? '',
  }
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const supabase = await createClient()

  const lookupRows = await fetchCategoryLookupRows(supabase)

  const { data: product, error } = await supabase
    .from('products')
    .select(
      `
      id,
      slug,
      title,
      description,
      status,
      brand,
      dimensions,
      medium,
      year,
      is_print,
      product_categories ( category_id ),
      product_images ( file_path, alt, sort_order ),
      variants (
        id,
        sku,
        option1,
        option2,
        option3,
        created_at,
        prices ( amount_cents, compare_at_cents ),
        inventory ( quantity, low_stock_threshold )
      )
    `
    )
    .eq('id', id)
    .single()

  if (error || !product) {
    notFound()
  }

  const row = product as ProductRow
  const initialForm = buildInitialForm(row)
  const initialCategoryIds = (row.product_categories || []).map((pc) => pc.category_id).filter(Boolean)
  const variantCount = row.variants?.length ?? 0

  return (
    <ProductForm
      categories={normalizeCategoryOptions(lookupRows)}
      mode="edit"
      productId={row.id}
      initialForm={initialForm}
      initialCategoryIds={initialCategoryIds}
      variantCount={variantCount}
    />
  )
}
