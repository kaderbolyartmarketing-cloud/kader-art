import Link from 'next/link'
import { 
  Package, 
  Upload, 
  Edit3, 
  Tag, 
  Plus,
  TrendingUp,
  Calendar,
  Users,
  BarChart3,
  Clock,
  CheckCircle,
  Play,
  Square
} from 'lucide-react'

export default function AdminDashboard() {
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
          <button className="admin-button-primary">
            <Plus className="w-4 h-4" />
            Add Artwork
          </button>
          <button className="admin-button-secondary">
            Import Products
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Orders</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">10</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Sales</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">246K</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Products</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">35</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Revenue</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">$100,000</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Profit</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">$100,000</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <h3 className="admin-stat-title">Total Refunds</h3>
            <div className="admin-stat-chart-icon">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-stat-number">1</div>
          <div className="admin-stat-change negative">
            <span className="admin-stat-arrow">↓</span>
            13.8%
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
          </div>
          <div className="admin-table">
            <div className="admin-table-header">
              <div className="admin-table-cell">PRODUCT</div>
              <div className="admin-table-cell">AVAILABILITY</div>
              <div className="admin-table-cell">TOTAL</div>
            </div>
            <div className="admin-table-body">
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-product-info">
                    <div className="admin-product-image admin-product-coat"></div>
                    <span>Women's Vintage Peacoat</span>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-availability in-stock">320 In Stock</span>
                </div>
                <div className="admin-table-cell">$29,192</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-product-info">
                    <div className="admin-product-image admin-product-sweater"></div>
                    <span>Women's Oatmeal Sweater</span>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-availability out-of-stock">Out of Stock</span>
                </div>
                <div className="admin-table-cell">$29,192</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-product-info">
                    <div className="admin-product-image admin-product-shirt"></div>
                    <span>Women's Denim Shirt</span>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-availability low-stock">3 In Stock</span>
                </div>
                <div className="admin-table-cell">$29,192</div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="admin-dashboard-card admin-orders-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Recent Orders</h3>
          </div>
          <div className="admin-table">
            <div className="admin-table-header">
              <div className="admin-table-cell">ORDER</div>
              <div className="admin-table-cell">STATUS</div>
              <div className="admin-table-cell">TOTAL</div>
            </div>
            <div className="admin-table-body">
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
                      <div className="admin-order-avatar-placeholder">SJ</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">#1234</div>
                      <div className="admin-order-customer">Sarah Johnson</div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-order-status completed">Completed</span>
                </div>
                <div className="admin-table-cell">$850</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
                      <div className="admin-order-avatar-placeholder">MC</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">#1235</div>
                      <div className="admin-order-customer">Michael Chen</div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-order-status processing">Processing</span>
                </div>
                <div className="admin-table-cell">$1,200</div>
              </div>
              <div className="admin-table-row">
                <div className="admin-table-cell">
                  <div className="admin-order-info">
                    <div className="admin-order-avatar">
                      <div className="admin-order-avatar-placeholder">EW</div>
                    </div>
                    <div className="admin-order-details">
                      <div className="admin-order-id">#1236</div>
                      <div className="admin-order-customer">Emma Wilson</div>
                    </div>
                  </div>
                </div>
                <div className="admin-table-cell">
                  <span className="admin-order-status pending">Pending</span>
                </div>
                <div className="admin-table-cell">$650</div>
              </div>
            </div>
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
