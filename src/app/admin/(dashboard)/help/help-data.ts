/** Searchable help categories (top grid). */
export type HelpCardIcon =
  | 'layout'
  | 'settings'
  | 'package'
  | 'upload'
  | 'mail'
  | 'barChart'
  | 'fileText'
  | 'tags'
  | 'presentation'

export type HelpCard = {
  id: string
  title: string
  description: string
  href: string
  learnLabel: string
  icon: HelpCardIcon
  /** Used for search + popular-topic shortcuts */
  tags: string[]
  featured?: boolean
}

export const HELP_CARDS: HelpCard[] = [
  {
    id: 'training-slides',
    title: 'Training slide shows',
    description:
      'Replayable walk-throughs for adding products and prints, tracking orders, emails, and managing content.',
    href: '/admin/help/training',
    learnLabel: 'Open slide shows',
    icon: 'presentation',
    tags: ['training', 'slides', 'tutorial', 'video', 'walkthrough', 'learn', 'deck', 'onboarding'],
  },
  {
    id: 'getting-started',
    title: 'Getting started',
    description:
      'Learn how the admin fits together: dashboard overview, navigation, and the order we recommend for go-live.',
    href: '/admin',
    learnLabel: 'Open dashboard',
    icon: 'layout',
    tags: ['dashboard', 'home', 'first', 'login', 'overview'],
  },
  {
    id: 'settings-integrations',
    title: 'Settings & integrations',
    description:
      'Pixels and GTM, Facebook browser + CAPI, Square payments, Resend email, and super-admin tools like Square catalog preview.',
    href: '/admin/settings',
    learnLabel: 'Open settings',
    icon: 'settings',
    tags: ['square', 'gtm', 'facebook', 'capi', 'resend', 'tracking', 'webhook', 'environment'],
    featured: true,
  },
  {
    id: 'products-catalog',
    title: 'Products & catalog',
    description:
      'Create and edit artworks, attach images, set pricing and categories, and keep the public shop accurate.',
    href: '/admin/products',
    learnLabel: 'Open products',
    icon: 'package',
    tags: ['sku', 'price', 'images', 'inventory', 'store'],
  },
  {
    id: 'import-csv',
    title: 'CSV import',
    description:
      'Bulk load or update products from a spreadsheet using the official template—ideal for migrations (e.g. Squarespace export).',
    href: '/admin/import',
    learnLabel: 'Open import',
    icon: 'upload',
    tags: ['csv', 'bulk', 'template', 'migration', 'squarespace'],
  },
  {
    id: 'email-marketing',
    title: 'Email marketing',
    description:
      'Connect Mailchimp, sync contacts with Prospect/Buyer/VIP tags, and push abandoned carts for recovery automations.',
    href: '/admin/email-marketing',
    learnLabel: 'Open email marketing',
    icon: 'mail',
    tags: ['mailchimp', 'audience', 'sync', 'newsletter', 'abandoned', 'prospect', 'buyer', 'vip'],
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description:
      'Traffic (first-party + GTM), engagement, and sales—including checkout funnels and recovery metrics where enabled.',
    href: '/admin/analytics/traffic',
    learnLabel: 'Open traffic analytics',
    icon: 'barChart',
    tags: ['traffic', 'sales', 'engagement', 'funnel', 'reports', 'gtm'],
  },
  {
    id: 'content-seo',
    title: 'Content & SEO',
    description:
      'Edit site pages and structured content, then tune titles, social cards, canonical URLs, and JSON-LD for search.',
    href: '/admin/content',
    learnLabel: 'Open content',
    icon: 'fileText',
    tags: ['cms', 'seo', 'metadata', 'json-ld', 'og', 'twitter'],
  },
  {
    id: 'categories',
    title: 'Categories',
    description:
      'Maintain the category tree used by the storefront and imports so navigation and filters stay consistent.',
    href: '/admin/categories',
    learnLabel: 'Open categories',
    icon: 'tags',
    tags: ['taxonomy', 'hierarchy', 'navigation', 'filters'],
  },
]

export type PopularTopic = {
  id: string
  label: string
  /** When set, fills the search box (cards + KB filter). */
  query?: string
  /** Scroll to knowledge base without changing query. */
  scrollToKb?: boolean
}

export const POPULAR_TOPICS: PopularTopic[] = [
  { id: 'start', label: 'Getting started', query: 'getting started' },
  { id: 'products', label: 'Products', query: 'products' },
  { id: 'analytics', label: 'Analytics', query: 'analytics' },
  { id: 'mailchimp', label: 'Mailchimp', query: 'mailchimp' },
  { id: 'kb', label: 'Documentation', scrollToKb: true },
]

export type KnowledgeBlock = {
  heading: string
  items: string[]
}

export type KnowledgeSection = {
  id: string
  title: string
  summary: string
  tags: string[]
  blocks: KnowledgeBlock[]
}

/** Long-form “how it works” reference; filtered by the same search as cards. */
export const KNOWLEDGE_SECTIONS: KnowledgeSection[] = [
  {
    id: 'kb-flow',
    title: 'How the storefront talks to this admin',
    summary:
      'The public site reads product and content data your team maintains here. Checkout uses Square; analytics can use GTM + first-party events together.',
    tags: ['architecture', 'checkout', 'square', 'supabase'],
    blocks: [
      {
        heading: 'Data flow (simplified)',
        items: [
          'Products, categories, and CMS content live in your database (Supabase). Edits in admin update what buyers see after the next page load or ISR refresh.',
          'Checkout: cart totals and line items are sent to Square (embedded checkout or payment links, depending on configuration). Orders and webhooks are tied to Square’s order/payment objects.',
          'Marketing contacts, newsletter signups, and abandoned checkouts sync to Mailchimp (audience tags + ecommerce carts) when API credentials and audience ID are configured.',
        ],
      },
      {
        heading: 'What is *not* automatic',
        items: [
          'Square Catalog (Item Library) and Squarespace inventory are separate systems unless a third-party sync was used. This admin’s product catalog is the source of truth for **this** site.',
          'Changing a pixel ID in Settings does not backfill historical analytics; it applies to new sessions after deploy/restart as usual for env-driven config.',
        ],
      },
    ],
  },
  {
    id: 'kb-settings',
    title: 'Settings: what each area controls',
    summary:
      'Super admins see the full settings workspace. Values are persisted to site settings / env as designed for each tab.',
    tags: ['settings', 'tracking', 'square', 'resend', 'facebook', 'capi', 'gtm'],
    blocks: [
      {
        heading: 'Tracking & analytics',
        items: [
          'GTM container ID: loads Google Tag Manager on the storefront when set. Use GTM for GA4, Ads, and other tags without redeploying code for every change.',
          'Facebook Pixel ID: browser pixel for Meta. When CAPI fields are set, purchase and key events can also be sent server-side for better attribution and deduplication.',
          'Admin routes are excluded from first-party “internal” analytics patterns where applicable so staff sessions do not pollute shopper metrics.',
        ],
      },
      {
        heading: 'Square',
        items: [
          'Server-side `SQUARE_ACCESS_TOKEN` and location IDs must match the same environment (sandbox vs production) as `NEXT_PUBLIC_SQUARE_*` or `SQUARE_ENVIRONMENT` so payments and catalog API calls authorize correctly.',
          'The optional Square catalog table in Settings is a **read-only diagnostic**: it lists ITEM rows from Square for reconciliation, not for editing the site catalog.',
        ],
      },
      {
        heading: 'Email',
        items: [
          'Transactional email (order confirmations, etc.) uses Resend (or configured provider) when API keys and templates are set.',
          'Test buttons send sample messages to verify DNS and keys—use a real inbox you control.',
        ],
      },
    ],
  },
  {
    id: 'kb-products-import',
    title: 'Products & CSV import',
    summary:
      'Day-to-day merchandising is manual product forms plus structured CSV import for bulk changes.',
    tags: ['products', 'import', 'csv', 'template', 'images', 'migration'],
    blocks: [
      {
        heading: 'Manual products',
        items: [
          'Use **Products → New** for one-off pieces. Fill title, slug, description, price, and categories before publishing.',
          'Images upload through the product editor; paths are stored for the storefront image components.',
        ],
      },
      {
        heading: 'CSV import',
        items: [
          'Download the latest **import template** from the Import page so column names match the importer.',
          'Imports run row-by-row: fix only failed rows from the summary, then re-upload—no need to re-send successful SKUs.',
          'Align category slugs with **Categories** before large imports to avoid validation errors.',
        ],
      },
    ],
  },
  {
    id: 'kb-content-seo',
    title: 'Content editor & SEO',
    summary:
      'Content keys map to page sections; SEO screens control HTML head and structured data.',
    tags: ['content', 'seo', 'cms', 'json-ld', 'canonical'],
    blocks: [
      {
        heading: 'Content',
        items: [
          'Pick a page from **Content**, edit blocks (hero, copy, galleries, etc.), and save. Preview in a separate tab when unsure of layout.',
          'Destructive changes are still “data”: keep backups or exports before mass rewrites.',
        ],
      },
      {
        heading: 'SEO',
        items: [
          'Set title and meta description for humans and search snippets.',
          'Open Graph and Twitter fields control how links look when shared.',
          'Canonical and robots directives affect indexing—only change when you understand the SEO impact.',
          'Validate JSON-LD in Google’s Rich Results Test after edits.',
        ],
      },
    ],
  },
  {
    id: 'kb-email',
    title: 'Mailchimp & abandoned checkout',
    summary:
      'Email marketing connects external audiences to on-site behavior when credentials and audience IDs are valid.',
    tags: [
      'mailchimp',
      'abandoned',
      'sync',
      'audience',
      'marketing',
      'newsletter',
      'prospect',
      'buyer',
      'vip',
      'cart',
      'tags',
    ],
    blocks: [
      {
        heading: 'Connection',
        items: [
          'Set MAILCHIMP_API_KEY, MAILCHIMP_SERVER_PREFIX (e.g. us21 from your API key), and MAILCHIMP_AUDIENCE_ID. Optional: MAILCHIMP_STORE_ID (default kader-boly-art) and NEXT_PUBLIC_SITE_URL for checkout links.',
          'The Email Marketing page creates or verifies a custom ecommerce store via the Mailchimp API (not the Shopify/Woo “connected stores” UI). Use connection status before large syncs.',
        ],
      },
      {
        heading: 'What gets pushed, and when',
        items: [
          'Newsletter signup (footer or popup) → saves to marketing_contacts, upserts the Mailchimp list member as subscribed, and tags Prospect.',
          'Abandoned checkout (shopper leaves checkout with an email) → stores the cart in abandoned_checkouts, then pushes a Mailchimp ecommerce cart (customer + products + line items + checkout URL) for abandoned-cart journeys.',
          'Purchase completed (Square webhook) → upserts marketing_contacts, creates a Mailchimp order, deletes any open Mailchimp abandoned carts for that email, and tags Buyer (plus VIP Collectors when lifetime spend is $1,000+).',
          'Admin “Sync Contacts + Tags” → backfills consented marketing_contacts into the audience and reconciles tags from source and spend.',
          'Admin “Sync Abandoned Carts” → pushes unrecovered, consented abandoned checkouts as ecommerce carts (batch catch-up for carts not yet in Mailchimp).',
        ],
      },
      {
        heading: 'Audience tags (for Mailchimp segments)',
        items: [
          'Prospect — newsletter signups. Create a segment on tag Prospect (optionally exclude Buyer).',
          'Buyer — any completed purchase. Applied on Square payment and on admin contact sync when source is purchase or total spend > 0.',
          'VIP Collectors — lifetime spend of $1,000+ USD (from marketing_contacts.total_spent).',
          'Tags stack: a Prospect who later buys keeps Prospect and gains Buyer (and VIP when eligible). Build segments in Mailchimp from these tags.',
        ],
      },
      {
        heading: 'Abandoned cart automations',
        items: [
          'Cart recovery email timing and copy are configured in Mailchimp (Customer Journey with an Abandons cart trigger on your custom API store)—not in this admin.',
          'When the shopper completes payment, open Mailchimp carts for that email are deleted so the abandoned-cart automation cancels.',
          'Monitor funnel metrics under Sales Analytics → Abandoned Cart; use Email Marketing for connection status and manual syncs.',
        ],
      },
    ],
  },
  {
    id: 'kb-analytics',
    title: 'Analytics tabs',
    summary:
      'Three lenses—traffic, engagement, sales—reuse the same underlying events where possible but surface different questions.',
    tags: ['analytics', 'traffic', 'engagement', 'sales', 'funnel'],
    blocks: [
      {
        heading: 'Traffic',
        items: [
          'Sessions, referrers, and landing patterns help validate campaigns and organic reach.',
        ],
      },
      {
        heading: 'Engagement',
        items: [
          'Scroll depth, time on page, and interaction proxies show whether content resonates.',
        ],
      },
      {
        heading: 'Sales',
        items: [
          'Revenue, conversion, and checkout-step drop-offs highlight friction. Pair with Square Dashboard for payment-level detail.',
        ],
      },
    ],
  },
]

export function cardSearchBlob(card: HelpCard): string {
  return [card.title, card.description, card.id, ...card.tags].join(' ').toLowerCase()
}

export function sectionSearchBlob(section: KnowledgeSection): string {
  const blockText = section.blocks
    .flatMap((b) => [b.heading, ...b.items])
    .join(' ')
  return [section.title, section.summary, section.id, ...section.tags, blockText].join(' ').toLowerCase()
}
