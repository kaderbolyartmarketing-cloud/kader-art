import type { Deck } from '../types'

export const trackingIntegrationsDeck: Deck = {
  id: 'tracking-integrations',
  title: 'Tracking and integrations',
  summary: 'How the Meta Pixel, Conversions API, Google Analytics, Square, Mailchimp, Resend, Supabase, and Netlify connect.',
  audience: 'super_admin',
  minutes: 8,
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
        { label: 'Netlify', detail: 'Hosts the site and holds secret settings' },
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
          title: 'In Netlify environment variables',
          body: 'Square, Supabase, Mailchimp, Resend, and Prodigi keys, plus the site address. A change needs a redeploy.',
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
        { title: 'API keys belong to a person', body: 'When ownership moves, create a new key from the new owner and update Netlify.' },
      ],
    },
    {
      id: 'supabase-netlify',
      layout: 'steps',
      title: 'Supabase and Netlify',
      steps: [
        { title: 'Supabase', body: 'Holds products, orders, content, admin users, and uploaded images. The service role key has full access, so treat it as the most sensitive secret.' },
        { title: 'Netlify', body: 'Builds and hosts the site from the GitHub repository, serves the domain with HTTPS, and stores environment variables.' },
        { title: 'GitHub', body: 'Holds the source code. Netlify redeploys when the main branch changes.' },
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'Admin Settings holds tracking IDs. Netlify holds secret keys.',
        'Pixel and CAPI share an event id so sales count once.',
        'Pick one GA4 delivery method.',
        'Square\'s webhook must point at the live domain.',
        'Mailchimp builds the reminder emails. Resend sends order emails.',
      ],
      nextDeckId: 'handover-demo',
    },
  ],
}
