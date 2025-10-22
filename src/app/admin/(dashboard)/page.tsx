import Link from 'next/link'

export default function AdminDashboard() {
  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <h1 className="admin-dashboard-title">Admin Dashboard</h1>
        <p className="admin-dashboard-subtitle">
          Manage your products, content, and site settings
        </p>
      </div>

      <div className="admin-dashboard-grid">
        {/* Products Management */}
        <div className="admin-card">
          <div className="admin-card-content">
            <div className="admin-card-header">
              <div className="admin-card-icon">
                <div className="admin-card-icon-bg blue">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
              </div>
              <div className="admin-card-body">
                <dl>
                  <dt className="admin-card-title">
                    Products
                  </dt>
                  <dd className="admin-card-description">
                    Manage inventory
                  </dd>
                </dl>
              </div>
            </div>
          </div>
          <div className="admin-card-footer">
            <div>
              <Link
                href="/admin/products"
                className="admin-card-link blue"
              >
                View products
              </Link>
            </div>
          </div>
        </div>

        {/* CSV Import */}
        <div className="admin-card">
          <div className="admin-card-content">
            <div className="admin-card-header">
              <div className="admin-card-icon">
                <div className="admin-card-icon-bg green">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                  </svg>
                </div>
              </div>
              <div className="admin-card-body">
                <dl>
                  <dt className="admin-card-title">
                    CSV Import
                  </dt>
                  <dd className="admin-card-description">
                    Bulk upload products
                  </dd>
                </dl>
              </div>
            </div>
          </div>
          <div className="admin-card-footer">
            <div>
              <Link
                href="/admin/import"
                className="admin-card-link green"
              >
                Import products
              </Link>
            </div>
          </div>
        </div>

        {/* Content Management */}
        <div className="admin-card">
          <div className="admin-card-content">
            <div className="admin-card-header">
              <div className="admin-card-icon">
                <div className="admin-card-icon-bg purple">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
              </div>
              <div className="admin-card-body">
                <dl>
                  <dt className="admin-card-title">
                    Content
                  </dt>
                  <dd className="admin-card-description">
                    Edit site content
                  </dd>
                </dl>
              </div>
            </div>
          </div>
          <div className="admin-card-footer">
            <div>
              <Link
                href="/admin/content"
                className="admin-card-link purple"
              >
                Manage content
              </Link>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="admin-card">
          <div className="admin-card-content">
            <div className="admin-card-header">
              <div className="admin-card-icon">
                <div className="admin-card-icon-bg yellow">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                </div>
              </div>
              <div className="admin-card-body">
                <dl>
                  <dt className="admin-card-title">
                    Categories
                  </dt>
                  <dd className="admin-card-description">
                    Organize products
                  </dd>
                </dl>
              </div>
            </div>
          </div>
          <div className="admin-card-footer">
            <div>
              <Link
                href="/admin/categories"
                className="admin-card-link yellow"
              >
                Manage categories
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
