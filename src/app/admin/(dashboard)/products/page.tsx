import Link from 'next/link'
import { Suspense } from 'react'
import { Plus, Upload } from 'lucide-react'
import { createClient } from '../../../../lib/supabase/server'
import { fetchCategoryLookupRows, rootCategoryFilterOptions } from '../../../../lib/supabase/category-lookup'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  resolveAdminCategoryPresentation,
  resolveStorefrontProductPath,
  type CategoryLookupRow,
} from '../../../../lib/storefront/product-path'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'
import ProductsInventoryClient, { type AdminProductRow } from './products-inventory-client'

export const dynamic = 'force-dynamic'

type RawProduct = {
  id: string
  title: string
  slug: string
  status: string
  created_at: string
  product_categories: { categories: unknown }[] | null
  product_images: { file_path: string; alt: string | null; sort_order: number | null }[] | null
  variants: {
    sku: string
    created_at: string
    prices: { amount_cents: number }[] | null
    inventory: { quantity: number; low_stock_threshold: number | null }[] | null
  }[] | null
}

function mapToRow(product: RawProduct, categoryById: Map<string, CategoryLookupRow>): AdminProductRow {
  const cats = enrichLinkedCategories(
    hydrateLinkedCategories(parseLinkedCategories(product.product_categories), categoryById),
    categoryById
  )
  const pres = resolveAdminCategoryPresentation(cats)

  const variants = [...(product.variants || [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const v0 = variants[0]
  const inv = getVariantInventory(v0?.inventory)
  const qty = inv?.quantity ?? 0
  const low = inv?.low_stock_threshold ?? 5
  const priceCents = v0?.prices?.[0]?.amount_cents ?? null

  const images = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )
  const img = images[0]

  const viewHref = resolveStorefrontProductPath(product.slug, cats)

  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    status: product.status === 'published' ? 'published' : 'draft',
    created_at: product.created_at,
    groupKey: pres.groupKey,
    categoryLabel: pres.categoryLabel,
    categorySlug: pres.topSlug,
    sku: v0?.sku ?? '',
    priceCents,
    quantity: qty,
    lowStockThreshold: low,
    imageUrl: img?.file_path ?? null,
    imageAlt: img?.alt ?? null,
    viewHref,
  }
}

export default async function ProductsPage() {
  const supabase = await createClient()

  const [lookupRows, { data: products, error }] = await Promise.all([
    fetchCategoryLookupRows(supabase),
    supabase
      .from('products')
      .select(
        `
      id,
      title,
      slug,
      status,
      created_at,
      product_categories (
        categories (
          id,
          name,
          slug
        )
      ),
      product_images (
        file_path,
        alt,
        sort_order
      ),
      variants (
        sku,
        created_at,
        prices (
          amount_cents
        ),
        inventory (
          quantity,
          low_stock_threshold
        )
      )
    `
      )
      .order('created_at', { ascending: false }),
  ])

  if (error) {
    console.error('Error fetching products:', error)
  }

  const categoryById = buildCategoryById(lookupRows)
  const rows: AdminProductRow[] =
    (products as RawProduct[] | null)?.map((p) => mapToRow(p, categoryById)) ?? []
  const categoryOptionsBase = rootCategoryFilterOptions(lookupRows)
  const hasUncat = rows.some((r) => r.groupKey === 'uncategorized')
  const categoryOptions = hasUncat
    ? [...categoryOptionsBase, { slug: 'uncategorized', name: 'Uncategorized' }]
    : categoryOptionsBase

  return (
    <div className="admin-dash admin-prod-page">
      <header className="admin-dash-header">
        <div className="admin-dash-heading">
          <p className="admin-dash-eyebrow">Products</p>
          <h1 className="admin-dash-title">Products</h1>
          <p className="admin-dash-subtitle">Manage inventory, status, pricing, and storefront listings.</p>
        </div>
        <div className="admin-dash-actions">
          <Link href="/admin/products/new" className="admin-dash-button is-primary">
            <Plus className="admin-dash-icon-16" aria-hidden />
            Add product
          </Link>
          <Link href="/admin/import" className="admin-dash-button">
            <Upload className="admin-dash-icon-16" aria-hidden />
            Import CSV
          </Link>
        </div>
      </header>

      {error ? (
        <p className="admin-dash-error" role="alert">
          Unable to load products. Refresh the page to try again.
        </p>
      ) : (
        <Suspense fallback={<p className="admin-prod-loading">Loading products…</p>}>
          <ProductsInventoryClient products={rows} categoryOptions={categoryOptions} />
        </Suspense>
      )}
    </div>
  )
}
