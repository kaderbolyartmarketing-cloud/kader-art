import type { Deck } from '../types'

export const trackingIntegrationsDeck: Deck = {
  id: 'tracking-integrations',
  title: 'Tracking and integrations',
  summary: 'How the Meta Pixel, Conversions API, product feed, Google Analytics, Square, Mailchimp, Resend, Supabase, and Cloudflare connect.',
  audience: 'super_admin',
  minutes: 10,
  slides: [
    {
      id: 'intro',
      layout: 'title',
      title: 'Tracking and integrations',
      subtitle: 'The services behind the site and where each one is configured.',
    },
    {
      id: 'map',
      layout: 'flow',
      title: 'The big picture',
      intro: 'Each service has one job.',
      nodes: [
        { label: 'Cloudflare', detail: 'Hosts the site, serves the domain, and holds secret settings' },
        { label: 'Supabase', detail: 'Database, sign-in, and product images' },
        { label: 'Square', detail: 'Takes payment and sends a webhook when it succeeds' },
        { label: 'Resend', detail: 'Sends order emails' },
        { label: 'Mailchimp', detail: 'Audience, tags, and abandoned-cart data' },
        { label: 'Meta and Google', detail: 'Measure visits and sales' },
      ],
    },
    {
      id: 'where-settings-live',
      layout: 'steps',
      title: 'Two places for settings',
      steps: [
        {
          title: 'In this admin (Settings)',
          body: 'Facebook Pixel ID, CAPI token and test code, Google Tag Manager ID, and custom tracking HTML. Changes need no redeploy. Super admins only.',
        },
        {
          title: 'In Cloudflare variables',
          body: 'Square, Supabase, Mailchimp, Resend, and Prodigi keys, plus the site address. Set them on the Worker for both the build and the running site. A change needs a new build.',
        },
        { title: 'The full list', body: 'The Handover page, Reference tab, lists every variable by name. No values are shown anywhere.' },
      ],
    },
    {
      id: 'meta-pixel',
      layout: 'steps',
      title: 'Meta Pixel',
      intro: 'Measures what visitors do in the browser.',
      steps: [
        { title: 'Create the Pixel', body: 'In Meta Events Manager, connect a web data source and copy the Pixel ID.' },
        { title: 'Save it in Settings', body: 'Settings, Tracking & Analytics, Facebook Pixel ID. The site loads it on public pages.' },
        { title: 'Check it fires', body: 'Use the Meta Pixel Helper extension: PageView, ViewContent, AddToCart, InitiateCheckout, and Purchase.' },
        { title: 'Verify the domain', body: 'Add kaderboly.art in Meta Business Settings with its DNS record, and keep that record.' },
      ],
    },
    {
      id: 'capi',
      layout: 'flow',
      title: 'Conversions API (CAPI)',
      intro: 'The same events, also sent from the server so ad blockers and iOS cannot hide them.',
      nodes: [
        { label: 'Shopper buys', detail: 'Browser sends the Pixel event' },
        { label: 'Square webhook', detail: 'Server learns the payment succeeded' },
        { label: 'Server sends the event', detail: 'Using the saved CAPI access token' },
        { label: 'Meta de-duplicates', detail: 'Both copies share one event id and count once' },
      ],
    },
    {
      id: 'capi-care',
      layout: 'callout',
      title: 'Looking after CAPI',
      tone: 'warning',
      body: 'The access token is a password.',
      points: [
        'Keep it in a password manager. Never paste it into chat or email.',
        'Use the test event code only while testing, then clear it. Test events do not count for ads.',
        'If server events stop, check for an expired token, a wrong Pixel ID, or a Square webhook still pointing at the old domain.',
      ],
    },
    {
      id: 'product-feed',
      layout: 'flow',
      title: 'The product feed',
      intro: 'One feed built from your products serves Google and Meta shopping.',
      nodes: [
        { label: 'Your products', detail: 'Every published product in the admin' },
        { label: 'The feed', detail: 'Built live at /feeds/google-merchant.xml and refreshed about every 10 minutes' },
        { label: 'Google and Meta', detail: 'Merchant Center and the Meta catalog each fetch it on a schedule' },
        { label: 'Shopping listings and ads', detail: 'Shoppers see the artwork, price, and availability' },
        { label: 'Your product page', detail: 'The link opens the exact size and frame, with the same price' },
      ],
    },
    {
      id: 'social-shopping',
      layout: 'steps',
      title: 'How it is set up for social shopping',
      steps: [
        {
          title: 'One item for each option',
          body: 'A print becomes one feed item for every priced material, frame, and size, each with its own link and price. Items for one artwork share a group id. A single-price original is one item.',
        },
        {
          title: 'Same ids as the Pixel and CAPI',
          body: 'Feed ids match the content ids the Pixel and Conversions API send for cart, checkout, and purchase events, so Meta can tie sales to catalog items.',
        },
        {
          title: 'Pages confirm the price',
          body: 'Each product page carries structured data with its price and availability, so Google and Meta can check the feed against the page.',
        },
        {
          title: 'Connect the same address twice',
          body: 'Merchant Center and the Meta catalog both fetch https://www.kaderboly.art/feeds/google-merchant.xml on a schedule. It only works while the domain points at the live site.',
        },
        {
          title: 'Check what was left out',
          body: 'Add ?format=report to the feed address. It lists products skipped for a missing image or price, prints with no explicit prices, and short descriptions.',
        },
        {
          title: 'Not carried by the feed',
          body: 'Shipping and tax are not in the feed. Set them in Merchant Center, or items can be disapproved.',
        },
      ],
    },
    {
      id: 'google',
      layout: 'callout',
      title: 'Google Analytics and the Google tag',
      tone: 'info',
      body: 'Choose one delivery method for GA4: Google Tag Manager, or the pasted Google tag snippet.',
      points: [
        'Tag Manager: enter the container ID in Settings and add the GA4 tag inside Tag Manager.',
        'Snippet: leave the Tag Manager box empty and paste the snippet into Custom HTML. The site then sends purchase and cart events itself.',
        'Never both. Using both counts every visit twice.',
        'Check results in GA4 under Realtime or DebugView.',
      ],
    },
    {
      id: 'square',
      layout: 'steps',
      title: 'Square payments',
      steps: [
        { title: 'Checkout', body: 'Cart totals go to Square, which collects payment on the checkout page.' },
        { title: 'Webhook', body: 'Square tells the site when payment succeeds. This is what creates emails, Mailchimp updates, and the Purchase event.' },
        { title: 'Keep it pointed at the live domain', body: 'The webhook address ends in /api/webhooks/square. Update it whenever the domain changes.' },
        { title: 'Match the environment', body: 'Sandbox and production values must not be mixed.' },
      ],
    },
    {
      id: 'mailchimp-resend',
      layout: 'steps',
      title: 'Mailchimp and Resend',
      steps: [
        { title: 'Resend', body: 'Order confirmations, sale alerts, and status updates. The sending domain is updates.kaderboly.art.' },
        { title: 'Mailchimp', body: 'Newsletter sign-ups, Buyer and VIP tags, and abandoned-cart data. The reminder emails are built in Mailchimp.' },
        { title: 'API keys belong to a person', body: 'When ownership moves, create a new key from the new owner and update Cloudflare.' },
      ],
    },
    {
      id: 'supabase-cloudflare',
      layout: 'steps',
      title: 'Supabase and Cloudflare',
      steps: [
        { title: 'Supabase', body: 'Holds products, orders, content, admin users, and uploaded images. The secret key has full access, so treat it as the most sensitive secret.' },
        { title: 'Cloudflare', body: 'Builds and hosts the site from the GitHub repository as a Worker, serves the domain with HTTPS, runs DNS, resizes images, and stores environment variables.' },
        { title: 'GitHub', body: 'Holds the source code. Cloudflare rebuilds when the main branch changes.' },
        { title: 'Free-plan limits', body: 'Watch the Worker metrics for CPU-time errors, and the image count. Workers Paid is the fallback if either is hit.' },
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'Admin Settings holds tracking IDs. Cloudflare holds secret keys.',
        'Pixel and CAPI share an event id so sales count once.',
        'One product feed serves Google and Meta shopping. Connect the same address in both, and set shipping and tax in Merchant Center.',
        'Pick one GA4 delivery method.',
        'Square\'s webhook must point at the live domain.',
        'Mailchimp builds the reminder emails. Resend sends order emails.',
      ],
      nextDeckId: 'handover-demo',
    },
  ],
}
