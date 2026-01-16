import { 
  Plus,
  BarChart3
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '../../../lib/supabase/server'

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
  prices: Price[]
  inventory: Inventory[]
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
    .eq('event_type', 'page_view')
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
    <div className="admin-dashboard">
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
            <Plus className="w-4 h-4" />
            Add Artwork
          </Link>
          <Link href="/admin/import" className="admin-button-secondary">
            Import Products
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Products</h3>
            <div className="admin-stat-chart-icon">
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
            <div className="admin-stat-chart-icon">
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
            <div className="admin-stat-chart-icon">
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
            <div className="admin-stat-chart-icon">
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
            <h3 className="admin-stat-title">Est. Revenue (30d)</h3>
            <div className="admin-stat-chart-icon">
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
            <div className="admin-stat-chart-icon">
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
        {/* Statistics Chart */}
        {/* <div className="admin-dashboard-card admin-chart-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Statistics</h3>
            <select className="admin-chart-filter">
              <option>Last 6 months</option>
              <option>Last 3 months</option>
              <option>Last year</option>
            </select>
          </div>
          <div className="admin-line-chart-container">
            <div className="admin-line-chart">
              <div className="admin-chart-lines">
                <div className="admin-chart-line admin-chart-line-purple">
                  <div className="admin-chart-line-fill"></div>
                </div>
                <div className="admin-chart-line admin-chart-line-blue">
                  <div className="admin-chart-line-fill"></div>
                </div>
              </div>
              <div className="admin-chart-labels">
                <div className="admin-chart-label">
                  <div className="admin-chart-label-dot admin-chart-label-purple"></div>
                  <span>Products sold</span>
                </div>
                <div className="admin-chart-label">
                  <div className="admin-chart-label-dot admin-chart-label-blue"></div>
                  <span>Total views</span>
                </div>
              </div>
            </div>
          </div>
        </div> */}

        {/* Welcome Card */}
        {/* <div className="admin-dashboard-card admin-welcome-card">
          <div className="admin-welcome-content">
            <div className="admin-welcome-avatar">
              <div className="admin-welcome-avatar-placeholder">J</div>
            </div>
            <h3 className="admin-welcome-title">Good Evening John</h3>
            <p className="admin-welcome-message">
              You have done 70% sale today. Check your new badge in your profile
            </p>
            <button className="admin-welcome-button">Check Now</button>
          </div>
        </div> */}

        {/* Top Products */}
        <div className="admin-dashboard-card admin-table-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Top Products</h3>
            <Link href="/admin/products" className="admin-view-all-link">
              View All
            </Link>
          </div>
          <div className="admin-table">
            <div className="admin-table-header">
              <div className="admin-table-cell">PRODUCT</div>
              <div className="admin-table-cell">AVAILABILITY</div>
              <div className="admin-table-cell">PRICE</div>
            </div>
            <div className="admin-table-body">
              {topProducts && topProducts.length > 0 ? (
                topProducts.map((product: DashboardProduct) => {
                  const inventory = product.variants?.[0]?.inventory?.[0]
                  const price = product.variants?.[0]?.prices?.[0]
                  const image = product.product_images?.[0]
                  const quantity = inventory?.quantity || 0
                  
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
                      <div className="admin-table-cell">
                        <div className="admin-product-info">
                          <div className="admin-product-image">
                            {image?.file_path ? (
                              <Image
                                src={image.file_path}
                                alt={product.title}
                                width={40}
                                height={40}
                                className="w-full h-full object-cover rounded"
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
                      <div className="admin-table-cell">
                        <span className={`admin-availability ${availabilityClass}`}>
                          {availabilityText}
                        </span>
                      </div>
                      <div className="admin-table-cell">
                        {price ? formatCurrency(price.amount_cents) : 'N/A'}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="admin-table-row">
                  <div className="admin-table-cell" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem' }}>
                    <p className="text-gray-500">No products yet. <Link href="/admin/import" className="text-blue-600 hover:underline">Import products</Link> to get started.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="admin-dashboard-card admin-orders-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Recent Activity</h3>
            <Link href="/admin/analytics" className="admin-view-all-link">
              View Analytics
            </Link>
          </div>
          <div className="admin-table">
            <div className="admin-table-header">
              <div className="admin-table-cell">EVENT</div>
              <div className="admin-table-cell">PRODUCT</div>
              <div className="admin-table-cell">TIME</div>
            </div>
            <div className="admin-table-body">
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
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
                <div className="admin-table-cell">
                  <span className="admin-order-status completed">Last 30 days</span>
                </div>
                <div className="admin-table-cell">{formatNumber(totalPageviews || 0)} views</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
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
                <div className="admin-table-cell">
                  <span className="admin-order-status processing">Active</span>
                </div>
                <div className="admin-table-cell">Last 30d</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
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
                <div className="admin-table-cell">
                  <span className="admin-order-status completed">Live</span>
                </div>
                <div className="admin-table-cell">{totalProducts || 0} total</div>
              </div>
            </div>
          </div>
          <div style={{ padding: '1rem', textAlign: 'center', borderTop: '1px solid #e5e7eb' }}>
            <p className="text-sm text-gray-600">
              Note: Full order tracking will be available once Square/Shopify integration is complete.
            </p>
          </div>
        </div>

        {/* Upcoming Appointments */}
        {/* <div className="admin-dashboard-card admin-appointments-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Upcoming Appointments</h3>
          </div>
          <div className="admin-appointments-list">
            {[
              { name: 'Peter Dawson', time: '6/01 15.00ns', initial: 'P' },
              { name: 'Grace Wilson', time: '6/01 16.00ns', initial: 'G' },
              { name: 'John Smith', time: '6/01 17.00ns', initial: 'J' },
              { name: 'Maria Garcia', time: '6/01 18.00ns', initial: 'M' },
            ].map((appointment, index) => (
              <div key={index} className="admin-appointment-item">
                <div className="admin-appointment-avatar">
                  <div className="admin-appointment-avatar-placeholder">
                    {appointment.initial}
                  </div>
                </div>
                <div className="admin-appointment-info">
                  <div className="admin-appointment-name">{appointment.name}</div>
                  <div className="admin-appointment-time">{appointment.time}</div>
                </div>
                <button className="admin-appointment-cancel">Cancel</button>
              </div>
            ))}
          </div>
        </div> */}

        {/* Calendar */}
        {/* <div className="admin-dashboard-card admin-calendar-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">September 2020</h3>
            <div className="admin-calendar-nav">
              <button className="admin-calendar-nav-btn">‹</button>
              <button className="admin-calendar-nav-btn">›</button>
            </div>
          </div>
          <div className="admin-calendar">
            <div className="admin-calendar-header">
              <div className="admin-calendar-day">Su</div>
              <div className="admin-calendar-day">Mo</div>
              <div className="admin-calendar-day">Tu</div>
              <div className="admin-calendar-day">We</div>
              <div className="admin-calendar-day">Th</div>
              <div className="admin-calendar-day">Fr</div>
              <div className="admin-calendar-day">Sa</div>
            </div>
            <div className="admin-calendar-grid">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                <div 
                  key={day} 
                  className={`admin-calendar-date ${
                    day === 8 ? 'admin-calendar-date-highlight' : 
                    day >= 15 && day <= 18 ? 'admin-calendar-date-range' : ''
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>
        </div> */}
      </div>
    </div>
  )
}

