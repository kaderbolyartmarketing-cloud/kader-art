import Link from 'next/link'

export const metadata = {
  title: 'Help - Admin Dashboard',
  description: 'How to use each section of the Kader Boly Art admin dashboard.',
}

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

const quickLinks = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Products', href: '/admin/products' },
  { label: 'Import CSV', href: '/admin/import' },
  { label: 'Email Marketing', href: '/admin/email-marketing' },
  { label: 'Traffic Analytics', href: '/admin/analytics/traffic' },
  { label: 'Sales Analytics', href: '/admin/analytics/sales' },
  { label: 'Settings', href: '/admin/settings' },
] as const

const helpCards = [
  {
    id: 'tracking',
    title: 'Tracking & Analytics',
    summary:
      'Configure first-party analytics + GTM/Facebook safely, and verify admin pages are excluded.',
    href: '/admin/settings',
    hrefLabel: 'Open Settings',
    bullets: [
      'Set GTM and Facebook Pixel IDs under Tracking & Analytics.',
      'Internal first-party tracking ignores all /admin routes.',
      'Use Traffic, Engagement, and Sales tabs to validate event flow.',
      'For purchase events, confirm both success-page + webhook paths are healthy.',
    ],
  },
  {
    id: 'product-upload',
    title: 'Product Upload & Images',
    summary:
      'Create products manually or in bulk with CSV import, then upload and map product images.',
    href: '/admin/import',
    hrefLabel: 'Open Import',
    bullets: [
      'Download and use the product CSV template before import.',
      'Validate categories/slugs to avoid row-level import errors.',
      'Use product image upload endpoint from product forms for clean storage paths.',
      'Review import summary and fix only failed rows, then re-upload.',
    ],
  },
  {
    id: 'email-marketing',
    title: 'Email Marketing',
    summary:
      'Manage list growth and campaigns from marketing contacts and abandoned checkout sync.',
    href: '/admin/email-marketing',
    hrefLabel: 'Open Email Marketing',
    bullets: [
      'Check connection status and active audience before syncing.',
      'Sync marketing contacts and abandoned checkout audiences separately or together.',
      'Use sync result counts/errors to resolve invalid emails or merge conflicts.',
      'Run periodic syncs after promotions or high traffic windows.',
    ],
  },
  {
    id: 'mailchimp',
    title: 'Mailchimp Setup',
    summary:
      'Connect Mailchimp with API credentials and audience mapping for reliable audience sync.',
    href: '/admin/email-marketing',
    hrefLabel: 'View Connection',
    bullets: [
      'Required env vars: MAILCHIMP_API_KEY, MAILCHIMP_SERVER_PREFIX, MAILCHIMP_AUDIENCE_ID.',
      'Validate audience name/ID in the connection card before any sync.',
      'If connection fails, check key scope and server prefix region.',
      'Use export endpoints only for advanced ops/debug workflows.',
    ],
  },
  {
    id: 'abandoned-checkout',
    title: 'Abandoned Checkout Recovery',
    summary:
      'Track abandonment, sync to Mailchimp, and run recovery campaigns tied to consent.',
    href: '/admin/analytics/sales',
    hrefLabel: 'Open Sales Analytics',
    bullets: [
      'Review Abandoned Cart funnel to measure leakage by stage.',
      'Ensure checkout email capture is present for recoverable records.',
      'Sync abandoned checkouts to Mailchimp and trigger automation flows.',
      'Track recovered revenue and tune timing/content of reminder emails.',
    ],
  },
  {
    id: 'content-seo',
    title: 'Content & SEO',
    summary:
      'Edit page content and metadata, including JSON-LD, social cards, and canonical settings.',
    href: '/admin/content',
    hrefLabel: 'Open Content',
    bullets: [
      'Edit blocks in Content and use preview to validate layout/copy.',
      'Use the SEO editor for title/description/OpenGraph/Twitter card fields.',
      'Set canonical + robots carefully for indexability.',
      'Validate JSON-LD before publish.',
    ],
  },
] as const

export default function AdminHelpPage() {
  return (
    <div className="admin-help-center">
      <header className="admin-help-center-header">
        <div>
          <h1 className="admin-help-center-title">Help Center</h1>
          <p className="admin-help-center-subtitle">
            Access guides and support for tracking, product operations, email marketing, and recovery workflows.
          </p>
        </div>
        <div className="admin-help-center-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input type="text" placeholder="Ask a question or search..." aria-label="Search help articles" disabled />
        </div>
      </header>

      <div className="admin-help-center-layout">
        <aside className="admin-help-center-sidebar">
          <section className="admin-help-center-panel">
            <h2 className="admin-help-center-panel-title">Quick links</h2>
            <div className="admin-help-center-links">
              {quickLinks.map((item) => (
                <Link key={item.href} href={item.href} className="admin-help-center-link">
                  {item.label}
                </Link>
              ))}
            </div>
          </section>

          <section className="admin-help-center-panel">
            <h2 className="admin-help-center-panel-title">Recommended sequence</h2>
            <ol className="admin-help-center-steps">
              <li>Configure tracking and pixels in Settings.</li>
              <li>Upload products via form or CSV import.</li>
              <li>Connect Mailchimp and sync audiences.</li>
              <li>Monitor Traffic and Sales analytics.</li>
            </ol>
          </section>
        </aside>

        <main className="admin-help-center-main">
          <div className="admin-help-center-grid">
            {helpCards.map((card) => (
              <article key={card.id} id={card.id} className="admin-help-center-card">
                <div className="admin-help-center-card-head">
                  <h2 className="admin-help-center-card-title">{card.title}</h2>
                  <Link href={card.href} className="admin-help-center-card-link">
                    {card.hrefLabel}
                  </Link>
                </div>
                <p className="admin-help-center-card-summary">{card.summary}</p>
                <ul className="admin-help-center-card-list">
                  {card.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}
