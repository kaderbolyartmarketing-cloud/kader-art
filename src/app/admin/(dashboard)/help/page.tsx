import Link from 'next/link'

export const metadata = {
  title: 'Help - Admin Dashboard',
  description: 'How to use each section of the Kader Boly Art admin dashboard.',
}

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

const sections = [
  { id: 'dashboard', title: 'Dashboard', href: '/admin' },
  { id: 'products', title: 'Products', href: '/admin/products' },
  { id: 'import', title: 'Import Products (CSV)', href: '/admin/import' },
  { id: 'content', title: 'Content', href: '/admin/content' },
  { id: 'content-seo', title: 'Content SEO', href: '/admin/content/home/seo' },
  { id: 'categories', title: 'Categories', href: '/admin/categories' },
  { id: 'email-marketing', title: 'Email Marketing', href: '/admin/email-marketing' },
  { id: 'analytics-traffic', title: 'Analytics – Traffic', href: '/admin/analytics/traffic' },
  { id: 'analytics-engagement', title: 'Analytics – Engagement', href: '/admin/analytics/engagement' },
  { id: 'analytics-sales', title: 'Analytics – Sales', href: '/admin/analytics/sales' },
  { id: 'checkout-demo', title: 'Checkout Demo', href: '/admin/checkout-demo' },
  { id: 'settings', title: 'Settings', href: '/admin/settings' },
] as const

export default function AdminHelpPage() {
  return (
    <div className="admin-help">
      {/* Header */}
      <header className="admin-help-header">
        <div className="admin-help-title-section">
          <h1 className="admin-help-title">Help &amp; How To Guide</h1>
          <p className="admin-help-subtitle">
            Learn how to use each part of the Kader Boly Art admin dashboard.
          </p>
        </div>
      </header>

      <div className="admin-help-layout">
        {/* Table of contents */}
        <aside className="admin-help-toc" aria-label="Quick navigation">
          <div className="admin-import-card admin-help-toc-card">
            <h2 className="admin-import-card-title">Quick navigation</h2>
            <p className="admin-import-card-description">
              Jump directly to a specific section of the CMS.
            </p>
            <nav className="admin-help-toc-list">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="admin-button secondary admin-help-toc-link"
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Sections */}
        <main className="admin-help-content" aria-label="Help sections">
          <div className="admin-products-list admin-help-content-card">
            <div className="admin-import-section">
          {/* Dashboard */}
          <section id="dashboard" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Dashboard</h2>
              <p className="admin-products-subtitle">
                The dashboard gives you a quick overview of recent activity, product performance,
                and high-level analytics.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Open the <Link href="/admin">Dashboard</Link> from the left sidebar.</li>
                <li>Review key metrics such as total products, published products, and recent sales.</li>
                <li>Use the quick links to jump to Products, Import, or Analytics sections.</li>
                <li>Scroll down to see top-performing artworks and recent activity.</li>
              </ol>
            </div>
          </section>

          {/* Products */}
          <section id="products" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Products</h2>
              <p className="admin-products-subtitle">
                Manage all artworks and products that appear on the storefront.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Go to <Link href="/admin/products">Products</Link> in the sidebar.</li>
                <li>Use the list to review each product&apos;s title, categories, price, and inventory.</li>
                <li>
                  Click <strong>Add Product</strong> to manually create a new artwork, including images,
                  variants, pricing, and inventory.
                </li>
                <li>
                  Click <strong>Edit</strong> on any product to update details, or <strong>View</strong> to
                  open the product on the live site.
                </li>
                <li>
                  To bulk-create products from a spreadsheet, use the <Link href="/admin/import">Import</Link>{' '}
                  page instead.
                </li>
              </ol>
            </div>
          </section>

          {/* Import */}
          <section id="import" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Import Products (CSV)</h2>
              <p className="admin-products-subtitle">
                Upload a CSV file to create or update many artworks at once.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Open <Link href="/admin/import">Import</Link> from the sidebar.</li>
                <li>Download the CSV template to ensure your columns and formatting are correct.</li>
                <li>Fill in product details including titles, descriptions, dimensions, medium, year, and variants.</li>
                <li>Return to the Import page and choose your completed CSV file.</li>
                <li>Click <strong>Upload &amp; Process</strong> and wait for the results summary.</li>
                <li>
                  Review how many rows were processed, created, or updated, and fix any reported row-level errors.
                </li>
              </ol>
            </div>
          </section>

          {/* Content */}
          <section id="content" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Content</h2>
              <p className="admin-products-subtitle">
                Edit copy and content blocks for core pages like Home, Artist, Artwork, Contact, Studio Tour,
                Privacy Policy, and Terms of Service.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Go to <Link href="/admin/content">Content</Link> in the sidebar.</li>
                <li>Select the page you want to edit from the list on the left.</li>
                <li>
                  Use the content block fields (e.g., hero titles, subtitles, sections) to update text as needed.
                </li>
                <li>
                  Use the live preview iframe on the right to see your changes in context. You can toggle
                  highlight mode to see which block controls each part of the page.
                </li>
                <li>Click <strong>Save Changes</strong> to persist your updates to the database.</li>
                <li>
                  For more advanced SEO settings for a specific page, click the <strong>SEO</strong> link in the
                  Content panel or use the Content SEO section below.
                </li>
              </ol>
            </div>
          </section>

          {/* Content SEO */}
          <section id="content-seo" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Content SEO</h2>
              <p className="admin-products-subtitle">
                Configure SEO metadata and schema for each content page.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>
                  From <Link href="/admin/content">Content</Link>, click the <strong>SEO</strong> button for the
                  page you want to optimize, or open a known SEO URL such as{' '}
                  <Link href="/admin/content/home/seo">Home SEO</Link>.
                </li>
                <li>
                  Fill in meta title, description, and keywords to control how the page appears in search results.
                </li>
                <li>
                  Configure Open Graph and Twitter card fields (title, description, image) for social media sharing.
                </li>
                <li>
                  Set canonical URL and robots settings (e.g., <code>index, follow</code>) to guide search engines.
                </li>
                <li>
                  Use the JSON-LD editor to define schema markup (e.g., <code>WebPage</code>, <code>Article</code>),
                  and validate or format your JSON with the built-in tools.
                </li>
                <li>
                  Save your changes to update how the page integrates with <code>json-ld.tsx</code> and other SEO
                  infrastructure.
                </li>
              </ol>
            </div>
          </section>

          {/* Categories */}
          <section id="categories" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Categories</h2>
              <p className="admin-products-subtitle">
                Organize artworks into categories that map to storefront views like collections or series.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Open <Link href="/admin/categories">Categories</Link> from the sidebar.</li>
                <li>
                  Click <strong>Add Category</strong> to open the category modal and create a new category.
                </li>
                <li>
                  Enter a descriptive <strong>Name</strong>, confirm the auto-generated URL <strong>Slug</strong>,
                  and optionally add a description for SEO.
                </li>
                <li>Click <strong>Create Category</strong> and the new category will appear in the list.</li>
                <li>
                  Use <strong>Edit</strong> to update an existing category, or <strong>View</strong> to open the
                  associated storefront category page (e.g., <code>/artwork/&lt;slug&gt;</code>).
                </li>
              </ol>
            </div>
          </section>

          {/* Email Marketing */}
          <section id="email-marketing" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Email Marketing</h2>
              <p className="admin-products-subtitle">
                Connect to Mailchimp to sync marketing contacts and abandoned checkouts.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Go to <Link href="/admin/email-marketing">Email Marketing</Link> in the sidebar.</li>
                <li>
                  Review the connection status card to see whether Mailchimp is connected and which audience is
                  in use.
                </li>
                <li>
                  If needed, follow the on-screen instructions to configure API keys and audience in your
                  environment/config.
                </li>
                <li>
                  Use the sync controls to push <strong>Marketing Contacts</strong> and{' '}
                  <strong>Abandoned Checkouts</strong> into your Mailchimp audience.
                </li>
                <li>
                  For advanced workflows, you can also use the documented API endpoints such as{' '}
                  <code>/api/admin/marketing-contacts/export</code>.
                </li>
              </ol>
            </div>
          </section>

          {/* Analytics – Traffic */}
          <section id="analytics-traffic" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Analytics – Traffic</h2>
              <p className="admin-products-subtitle">
                Understand how visitors find and navigate your site.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>
                  Open <Link href="/admin/analytics/traffic">Traffic Analytics</Link> from the Analytics menu in
                  the sidebar.
                </li>
                <li>
                  Use the <strong>Traffic</strong> tab to see overall pageviews and sessions over time. Adjust the
                  period and granularity controls to zoom in or out.
                </li>
                <li>
                  Switch to <strong>Traffic Sources</strong> to see which channels (organic, direct, referral,
                  social, etc.) send visitors to the site.
                </li>
                <li>
                  Use the <strong>Search Keywords</strong> tab to see which search terms drive traffic to your
                  content.
                </li>
                <li>
                  Use the <strong>Geography</strong> tab to understand where visitors are located geographically.
                </li>
              </ol>
            </div>
          </section>

          {/* Analytics – Engagement */}
          <section id="analytics-engagement" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Analytics – Engagement</h2>
              <p className="admin-products-subtitle">
                Measure how visitors interact with your content and key actions on the site.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>
                  Open <Link href="/admin/analytics/engagement">Engagement Analytics</Link> from the Analytics
                  menu.
                </li>
                <li>
                  Use the <strong>Site Content</strong> tab to see which pages receive the most engagement and
                  how long visitors stay.
                </li>
                <li>
                  Review the <strong>Activity Log</strong> for a timeline of important actions and events.
                </li>
                <li>
                  Use the <strong>Form &amp; Button Conversions</strong> tab to see how often visitors complete
                  key calls-to-action (e.g., contact forms, newsletter signups).
                </li>
                <li>
                  Check the <strong>Site Search Keywords</strong> and <strong>RSS Subscribers</strong> tabs (if
                  enabled) to understand deeper engagement trends.
                </li>
              </ol>
            </div>
          </section>

          {/* Analytics – Sales */}
          <section id="analytics-sales" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Analytics – Sales</h2>
              <p className="admin-products-subtitle">
                Track revenue performance, product success, and the purchase funnel.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>
                  Open <Link href="/admin/analytics/sales">Sales Analytics</Link> from the Analytics menu in the
                  sidebar.
                </li>
                <li>
                  Use the main <strong>Sales</strong> tab to view revenue, orders, and average order value over
                  time.
                </li>
                <li>
                  Switch to <strong>Sales by Product</strong> to see which artworks or product variants are
                  driving the most revenue.
                </li>
                <li>
                  Use the <strong>Purchase Funnel</strong> tab to understand how many visitors move from product
                  views to cart, checkout, and completed orders.
                </li>
                <li>
                  Review the <strong>Abandoned Cart</strong> tab to identify lost sales and inform recovery
                  campaigns or email flows.
                </li>
              </ol>
            </div>
          </section>

          {/* Checkout Demo */}
          <section id="checkout-demo" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Checkout Demo</h2>
              <p className="admin-products-subtitle">
                Compare and test the two checkout implementation options before going live.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Go to <Link href="/admin/checkout-demo">Checkout Demo</Link> from the dashboard or sidebar.</li>
                <li>
                  Review the explanation cards for <strong>Option 1: Square Quick Pay</strong> (redirect) and{' '}
                  <strong>Option 2: Embedded Checkout</strong>.
                </li>
                <li>
                  Choose an option to see a fully interactive demo checkout using sample cart data and pricing.
                </li>
                <li>
                  Use this page to evaluate trade-offs in UX, tracking (e.g., GTM), and branding before selecting
                  a final implementation.
                </li>
              </ol>
            </div>
          </section>

          {/* Settings */}
          <section id="settings" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Settings</h2>
              <p className="admin-products-subtitle">
                Manage admin users and global site configuration such as tracking pixels.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Open <Link href="/admin/settings">Settings</Link> from the sidebar.</li>
                <li>
                  In the <strong>Admin Users</strong> section, review existing admins and, if you are a super
                  admin, invite or remove admin accounts.
                </li>
                <li>
                  Use the <strong>Notification</strong> settings to control who receives sales and system emails.
                </li>
                <li>
                  In the <strong>Tracking &amp; Analytics</strong> section, set your Google Tag Manager container
                  ID and Facebook Pixel ID. These will be injected on storefront and checkout pages but excluded
                  from admin views.
                </li>
                <li>
                  Save your changes to update the <code>site_settings</code> configuration used by the tracking
                  provider across the app.
                </li>
              </ol>
            </div>
          </section>

          {/* Developer / Debug (optional) */}
          <section id="developer" className="admin-import-block admin-help-section">
            <header className="admin-help-section-header">
              <h2 className="admin-import-instructions-title">Developer Tools (Advanced)</h2>
              <p className="admin-products-subtitle">
                Some admin URLs such as <code>/admin/debug</code> or <code>/admin/auth-debug</code> are intended
                for developers only.
              </p>
            </header>
            <div className="admin-import-instructions">
              <ol className="admin-import-instructions-list">
                <li>Use these pages only when debugging authentication, Supabase configuration, or analytics.</li>
                <li>They may expose internal details and should not be shared with non-admin users.</li>
                <li>For day-to-day content and shop management, you can safely ignore these tools.</li>
              </ol>
            </div>
          </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
