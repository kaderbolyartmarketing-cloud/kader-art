import { Plus } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '../../../lib/supabase/server'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'
import { fulfillmentStatusLabel } from '@/lib/orders/fulfillment-status'

interface ProductImage {
  file_path: string
}

interface Price {
  amount_cents: number
  currency: string
}

interface Variant {
  sku: string
  created_at: string
  prices: Price[]
  /** 1:1 embed is usually a single object; array also supported */
  inventory: unknown
}

interface DashboardProduct {
  id: string
  title: string
  product_images: ProductImage[]
  variants: Variant[]
}

interface DashboardOrder {
  id: string
  square_order_id: string | null
  customer_name: string | null
  customer_email: string | null
  total_amount: number | string | null
  currency: string | null
  fulfillment_status: string | null
  paid_at: string | null
  created_at: string
}

type StockState = 'in-stock' | 'low-stock' | 'out-of-stock'

const STOCK_LABELS: Record<StockState, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
}

const DEFAULT_LOW_STOCK_THRESHOLD = 5

function primaryVariant(variants: Variant[] | undefined): Variant | undefined {
  if (!variants?.length) return undefined
  return [...variants].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )[0]
}

function stockState(quantity: number, threshold: number): StockState {
  if (quantity <= 0) return 'out-of-stock'
  if (quantity <= threshold) return 'low-stock'
  return 'in-stock'
}

function toAmount(value: number | string | null): number {
  const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? 0))
  return Number.isFinite(n) ? n : 0
}

function formatMoney(amount: number, currency = 'USD', fractionDigits = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)
}

function formatCount(num: number): string {
  return new Intl.NumberFormat('en-US', { notation: num >= 10000 ? 'compact' : 'standard' }).format(num)
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(iso))
}

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const since = thirtyDaysAgo.toISOString()

  const [
    totalProductsRes,
    publishedProductsRes,
    productViewsRes,
    addToCartsRes,
    paidOrders30dRes,
    recentProductsRes,
    recentOrdersRes,
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase
      .from('analytics_events')
      .select('*', { count: 'exact', head: true })
      .eq('event_type', 'product_view')
      .gte('created_at', since),
    supabase
      .from('analytics_events')
      .select('*', { count: 'exact', head: true })
      .eq('event_type', 'add_to_cart')
      .gte('created_at', since),
    supabase
      .from('orders')
      .select('total_amount')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
      .gte('paid_at', since),
    supabase
      .from('products')
      .select(`
        id,
        title,
        product_images ( file_path ),
        variants (
          sku,
          created_at,
          prices ( amount_cents, currency ),
          inventory ( quantity, low_stock_threshold )
        )
      `)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('orders')
      .select(
        'id, square_order_id, customer_name, customer_email, total_amount, currency, fulfillment_status, paid_at, created_at'
      )
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const statsError = [
    totalProductsRes,
    publishedProductsRes,
    productViewsRes,
    addToCartsRes,
    paidOrders30dRes,
  ].some((res) => res.error)

  const totalProducts = totalProductsRes.count ?? 0
  const publishedProducts = publishedProductsRes.count ?? 0
  const productViews = productViewsRes.count ?? 0
  const addToCarts = addToCartsRes.count ?? 0
  const paidOrders30d = paidOrders30dRes.data ?? []
  const revenue30d = paidOrders30d.reduce((sum, o) => sum + toAmount(o.total_amount), 0)
  const viewToCart = productViews > 0 ? ((addToCarts / productViews) * 100).toFixed(1) : '0.0'

  const recentProducts = (recentProductsRes.data ?? []) as DashboardProduct[]
  const recentOrders = (recentOrdersRes.data ?? []) as DashboardOrder[]

  return (
    <div className="admin-dashboard admin-dashboard-home">
      <div className="admin-dashboard-header">
        <div className="admin-dashboard-title-section">
          <h1 className="admin-dashboard-title">Dashboard</h1>
          <p className="admin-dashboard-subtitle">
            Manage your art inventory, track sales, and grow your business.
          </p>
        </div>
        <div className="admin-dashboard-actions">
          <Link href="/admin/products/new" className="admin-button-primary">
            <Plus className="w-4 h-4" aria-hidden />
            Add product
          </Link>
          <Link href="/admin/import" className="admin-button-secondary">
            Import CSV
          </Link>
        </div>
      </div>

      <section aria-labelledby="dashboard-summary-heading">
        <h2 id="dashboard-summary-heading" className="sr-only">
          Summary, last 30 days
        </h2>
        {statsError ? (
          <p className="admin-dashboard-error" role="alert">
            Unable to load summary figures. Refresh the page to try again.
          </p>
        ) : (
          <dl className="admin-stats-grid">
            <div className="admin-stat-card">
              <dt className="admin-stat-title">Products</dt>
              <dd className="admin-stat-number">{formatCount(totalProducts)}</dd>
              <dd className="admin-stat-meta">{formatCount(publishedProducts)} published</dd>
            </div>
            <div className="admin-stat-card">
              <dt className="admin-stat-title">Orders (30 days)</dt>
              <dd className="admin-stat-number">{formatCount(paidOrders30d.length)}</dd>
              <dd className="admin-stat-meta">{formatMoney(revenue30d)} revenue</dd>
            </div>
            <div className="admin-stat-card">
              <dt className="admin-stat-title">Product views (30 days)</dt>
              <dd className="admin-stat-number">{formatCount(productViews)}</dd>
              <dd className="admin-stat-meta">Artwork page visits</dd>
            </div>
            <div className="admin-stat-card">
              <dt className="admin-stat-title">Add to cart (30 days)</dt>
              <dd className="admin-stat-number">{formatCount(addToCarts)}</dd>
              <dd className="admin-stat-meta">{viewToCart}% of product views</dd>
            </div>
          </dl>
        )}
      </section>

      <div className="admin-dashboard-grid">
        <section className="admin-dashboard-card" aria-labelledby="recent-products-heading">
          <div className="admin-card-header">
            <h2 id="recent-products-heading" className="admin-card-title">
              Recent products
            </h2>
            <Link href="/admin/products" className="admin-view-all-link">
              View all products
            </Link>
          </div>

          {recentProductsRes.error ? (
            <p className="admin-dashboard-error" role="alert">
              Unable to load products. Refresh the page to try again.
            </p>
          ) : recentProducts.length === 0 ? (
            <div className="admin-dash-empty">
              <p className="admin-dash-empty-title">No published products yet</p>
              <p className="admin-dash-empty-text">
                Published artworks appear here with their stock and price.
              </p>
              <Link href="/admin/products/new" className="admin-view-all-link">
                Add a product
              </Link>
            </div>
          ) : (
            <table className="admin-dash-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Stock</th>
                  <th scope="col" className="admin-dash-table-num">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentProducts.map((product) => {
                  const v0 = primaryVariant(product.variants)
                  const inventory = getVariantInventory(v0?.inventory)
                  const price = v0?.prices?.[0]
                  const image = product.product_images?.[0]
                  const quantity = Number(inventory?.quantity ?? 0)
                  const threshold = inventory?.low_stock_threshold ?? DEFAULT_LOW_STOCK_THRESHOLD
                  const state = stockState(quantity, threshold)

                  return (
                    <tr key={product.id}>
                      <td data-label="Product">
                        <div className="admin-product-info">
                          <div className="admin-product-image">
                            {image?.file_path ? (
                              <Image
                                src={image.file_path}
                                alt=""
                                width={48}
                                height={48}
                                className="admin-product-image-img"
                              />
                            ) : (
                              <div className="admin-product-image-placeholder" aria-hidden>
                                No image
                              </div>
                            )}
                          </div>
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="admin-product-name-link"
                          >
                            {product.title}
                          </Link>
                        </div>
                      </td>
                      <td data-label="Stock">
                        <span className={`admin-availability ${state}`}>{STOCK_LABELS[state]}</span>
                        <span className="admin-dash-subtext">
                          {quantity} {quantity === 1 ? 'unit' : 'units'}
                        </span>
                      </td>
                      <td data-label="Price" className="admin-dash-table-num">
                        {price ? formatMoney(price.amount_cents / 100, price.currency || 'USD') : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="admin-dashboard-card" aria-labelledby="recent-orders-heading">
          <div className="admin-card-header">
            <h2 id="recent-orders-heading" className="admin-card-title">
              Recent orders
            </h2>
            <Link href="/admin/orders" className="admin-view-all-link">
              View all orders
            </Link>
          </div>

          {recentOrdersRes.error ? (
            <p className="admin-dashboard-error" role="alert">
              Unable to load orders. Refresh the page to try again.
            </p>
          ) : recentOrders.length === 0 ? (
            <div className="admin-dash-empty">
              <p className="admin-dash-empty-title">No orders yet</p>
              <p className="admin-dash-empty-text">
                Paid orders appear here as soon as a customer checks out.
              </p>
            </div>
          ) : (
            <table className="admin-dash-table">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="admin-dash-table-num">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td data-label="Customer">
                      <span className="admin-dash-primary-text">
                        {order.customer_name || order.customer_email || 'Guest checkout'}
                      </span>
                      <span className="admin-dash-subtext">
                        {formatDate(order.paid_at ?? order.created_at)}
                        {order.square_order_id ? ` · #${order.square_order_id.slice(-6)}` : ''}
                      </span>
                    </td>
                    <td data-label="Status">{fulfillmentStatusLabel(order.fulfillment_status)}</td>
                    <td data-label="Total" className="admin-dash-table-num">
                      {formatMoney(toAmount(order.total_amount), order.currency || 'USD', 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  )
}
