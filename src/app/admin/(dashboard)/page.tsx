import { 
  Plus,
  BarChart3
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '../../../lib/supabase/server'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'

interface ProductImage {
  file_path: string
}

interface Price {
  amount_cents: number
  currency: string
}

interface Inventory {
  quantity: number
}

interface Variant {
  sku: string
  created_at: string
  prices: Price[]
  /** 1:1 embed is usually a single object; array also supported */
  inventory: Inventory | Inventory[] | null
}

function primaryVariant(variants: Variant[] | undefined): Variant | undefined {
  if (!variants?.length) return undefined
  return [...variants].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )[0]
}

interface DashboardProduct {
  id: string
  title: string
  slug: string
  product_images: ProductImage[]
  variants: Variant[]
}

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const supabase = await createClient()

  // Fetch products count
  const { count: totalProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })

  const { count: publishedProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'published')

  // Fetch top products by inventory and sales potential
  const { data: topProducts } = await supabase
    .from('products')
    .select(`
      id,
      title,
      slug,
      product_images (
        file_path
      ),
      variants (
        sku,
        created_at,
        prices (
          amount_cents,
          currency
        ),
        inventory (
          quantity
        )
      )
    `)
    .eq('status', 'published')
    .limit(3)

  // Get analytics data for stats
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const { count: totalPageviews } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('event_type', 'pageview')
    .gte('created_at', thirtyDaysAgo.toISOString())

  const { count: totalProductViews } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('event_type', 'product_view')
    .gte('created_at', thirtyDaysAgo.toISOString())

  const { count: totalAddToCarts } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('event_type', 'add_to_cart')
    .gte('created_at', thirtyDaysAgo.toISOString())

  const { count: totalOrders30d } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'paid')
    .not('paid_at', 'is', null)
    .gte('paid_at', thirtyDaysAgo.toISOString())

  // Calculate some revenue estimates (you can replace this with actual order data when implemented)
  const estimatedRevenue = (totalAddToCarts || 0) * 250 // Assuming average $250 per item

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100)
  }

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`
    }
    return num.toString()
  }
  return (
    <div className="admin-dashboard admin-dashboard-home">
      {/* Header */}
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
            Add Artwork
          </Link>
          <Link href="/admin/import" className="admin-button-secondary">
            Import Products
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="admin-stats-grid" aria-label="Dashboard summary">
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Products</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">{totalProducts || 0}</div>
          <div className="admin-stat-meta">
            {publishedProducts || 0} published
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Page Views (30d)</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">{formatNumber(totalPageviews || 0)}</div>
          <div className="admin-stat-meta">
            Last 30 days
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Product Views (30d)</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">{formatNumber(totalProductViews || 0)}</div>
          <div className="admin-stat-meta">
            Last 30 days
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Add to Cart (30d)</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">{totalAddToCarts || 0}</div>
          <div className="admin-stat-meta">
            Last 30 days
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Orders (30d)</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">{totalOrders30d || 0}</div>
          <div className="admin-stat-meta">
            Paid orders in last 30 days
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Est. Revenue (30d)</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">${formatNumber(estimatedRevenue)}</div>
          <div className="admin-stat-meta">
            Based on cart activity
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Conversion Rate</h3>
            <div className="admin-stat-chart-icon" aria-hidden>
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">
            {totalProductViews ? ((totalAddToCarts || 0) / totalProductViews * 100).toFixed(1) : 0}%
          </div>
          <div className="admin-stat-meta">
            View to cart
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="admin-dashboard-grid">
        {/* Top Products */}
        <div className="admin-dashboard-card admin-table-card admin-top-products-table">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Top Products</h3>
            <Link href="/admin/products" className="admin-view-all-link">
              View All
            </Link>
          </div>
          <div className="admin-table">
            <div className="admin-table-header" aria-hidden>
              <div className="admin-table-cell">PRODUCT</div>
              <div className="admin-table-cell">AVAILABILITY</div>
              <div className="admin-table-cell">PRICE</div>
            </div>
            <div className="admin-table-body">
              {topProducts && topProducts.length > 0 ? (
                topProducts.map((product: DashboardProduct) => {
                  const v0 = primaryVariant(product.variants)
                  const inventory = getVariantInventory(v0?.inventory)
                  const price = v0?.prices?.[0]
                  const image = product.product_images?.[0]
                  const quantity = Number(inventory?.quantity ?? 0)
                  
                  let availabilityClass = 'in-stock'
                  let availabilityText = `${quantity} In Stock`
                  
                  if (quantity === 0) {
                    availabilityClass = 'out-of-stock'
                    availabilityText = 'Out of Stock'
                  } else if (quantity <= 3) {
                    availabilityClass = 'low-stock'
                    availabilityText = `${quantity} In Stock`
                  }
                  
                  return (
                    <div key={product.id} className="admin-table-row">
                      <div className="admin-table-cell" data-label="Product">
                        <div className="admin-product-info">
                          <div className="admin-product-image">
                            {image?.file_path ? (
                              <Image
                                src={image.file_path}
                                alt={product.title}
                                width={48}
                                height={48}
                                className="admin-product-image-img"
                              />
                            ) : (
                              <div className="admin-product-image-placeholder">No Image</div>
                            )}
                          </div>
                          <Link 
                            href={`/admin/products/${product.id}/edit`}
                            className="admin-product-name-link"
                          >
                            {product.title}
                          </Link>
                        </div>
                      </div>
                      <div className="admin-table-cell" data-label="Availability">
                        <span className={`admin-availability ${availabilityClass}`}>
                          {availabilityText}
                        </span>
                      </div>
                      <div className="admin-table-cell" data-label="Price">
                        {price ? formatCurrency(price.amount_cents) : 'N/A'}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="admin-table-row admin-table-row--empty">
                  <div className="admin-table-empty-cell">
                    <p className="admin-table-empty-text">
                      No products yet.{' '}
                      <Link href="/admin/import" className="admin-table-empty-link">
                        Import products
                      </Link>{' '}
                      to get started.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="admin-dashboard-card admin-orders-card admin-recent-activity-table">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Recent Activity</h3>
            <Link href="/admin/analytics/traffic" className="admin-view-all-link">
              View Analytics
            </Link>
          </div>
          <div className="admin-table">
            <div className="admin-table-header" aria-hidden>
              <div className="admin-table-cell">EVENT</div>
              <div className="admin-table-cell">STATUS</div>
              <div className="admin-table-cell">DETAIL</div>
            </div>
            <div className="admin-table-body">
              <div className="admin-table-row">
                <div className="admin-table-cell" data-label="Event">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar" aria-hidden>
                      <div className="admin-order-avatar-placeholder">📊</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">Recent Analytics</div>
                      <div className="admin-order-customer">
                        {totalProductViews || 0} product views
                      </div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell" data-label="Status">
                  <span className="admin-order-status completed">Last 30 days</span>
                </div>
                <div className="admin-table-cell" data-label="Detail">{formatNumber(totalPageviews || 0)} views</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell" data-label="Event">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar" aria-hidden>
                      <div className="admin-order-avatar-placeholder">🛒</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">Cart Activity</div>
                      <div className="admin-order-customer">
                        {totalAddToCarts || 0} items added
                      </div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell" data-label="Status">
                  <span className="admin-order-status processing">Active</span>
                </div>
                <div className="admin-table-cell" data-label="Detail">Last 30d</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell" data-label="Event">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar" aria-hidden>
                      <div className="admin-order-avatar-placeholder">🎨</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">Product Catalog</div>
                      <div className="admin-order-customer">
                        {publishedProducts || 0} published
                      </div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell" data-label="Status">
                  <span className="admin-order-status completed">Live</span>
                </div>
                <div className="admin-table-cell" data-label="Detail">{totalProducts || 0} total</div>
              </div>
            </div>
          </div>
          <div className="admin-orders-note">
            <p className="admin-orders-note-text">
              Note: Full order tracking will be available once Square/Shopify integration is complete.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

