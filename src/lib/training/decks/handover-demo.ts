import type { Deck } from '../types'

export const handoverDemoDeck: Deck = {
  id: 'handover-demo',
  title: 'Handover demo',
  summary: 'A walk-through for JW: what was built for launch, how ownership moves, and what is left.',
  audience: 'super_admin',
  minutes: 7,
  slides: [
    {
      id: 'intro',
      layout: 'title',
      title: 'Kader Boly Art: handover',
      subtitle: 'What was built, how ownership moves, and what is left to do.',
    },
    {
      id: 'built-for-launch',
      layout: 'steps',
      title: 'What was built for launch',
      steps: [
        { title: 'Old links keep working', body: 'Old Squarespace product addresses redirect permanently to the new product page, or to the shop if that product no longer exists.' },
        { title: 'Search-ready', body: 'A sitemap of every published product, a corrected robots file, and product details Google and Meta can read.' },
        { title: 'Shareable print options', body: 'A specific size, frame, and material can be linked directly, with its own price.' },
        { title: 'Google Merchant Center feed', body: 'A product feed built from the new site, using the new addresses.' },
        { title: 'Stronger Meta tracking', body: 'Browser and server events share one id, so sales are counted once and survive ad blockers.' },
        { title: 'GA4 support', body: 'Works with Tag Manager or the pasted Google tag.' },
      ],
    },
    {
      id: 'ownership-order',
      layout: 'flow',
      title: 'How ownership moves',
      intro: 'Order matters. Never remove the old owner before the new one is confirmed.',
      nodes: [
        { label: 'Create the Kader Gmail', detail: 'With 2-step verification' },
        { label: 'Add it to each service', detail: 'As an owner or administrator' },
        { label: 'Confirm it can sign in', detail: 'And that billing moved' },
        { label: 'Remove the old owner', detail: 'Agency and developer logins' },
        { label: 'Rotate keys', detail: 'Replace secrets people have seen' },
      ],
    },
    {
      id: 'accounts',
      layout: 'steps',
      title: 'Accounts to move',
      steps: [
        { title: 'Mailchimp, Search Console, GA4' },
        { title: 'Netlify, Supabase, GitHub' },
        { title: 'Resend (order emails)' },
        { title: 'Also confirm', body: 'Meta Business, Merchant Center, Square, Prodigi, and the domain registrar.' },
        { title: 'Where the steps are', body: 'The Handover page, Account transfer tab, has step-by-step instructions for each.' },
      ],
    },
    {
      id: 'dns',
      layout: 'callout',
      title: 'The domain cutover',
      tone: 'warning',
      body: 'Pointing kaderboly.art at Netlify is a DNS change, and the DNS is hosted at NS1, not Squarespace.',
      points: [
        'Add the domain in Netlify, then change the apex A records and the www record at NS1, or move DNS to Netlify.',
        'Keep the Resend and DMARC records. Only the website records change.',
        'Search Console is not verified through DNS today, so re-verify it after the move.',
        'Keep the domain renewed in Squarespace (it expires July 2027), or transfer it out, before cancelling the plan.',
      ],
    },
    {
      id: 'remaining',
      layout: 'steps',
      title: 'What is left',
      steps: [
        { title: 'Jimmy', body: 'Final end-to-end checks, social shopping research, DNS cutover, site address setting, tracking token, and Square webhook.' },
        { title: 'JW', body: 'The Kader Gmail, account transfers, Merchant Center re-claim, and the Mailchimp abandoned-cart automation.' },
        { title: 'After launch', body: 'Cancel Squarespace one month later, once the domain is safe.' },
        { title: 'Training', body: 'Walk the Kader team through these decks and the product form.' },
      ],
    },
    {
      id: 'handover-page',
      layout: 'callout',
      title: 'One place to track it all',
      tone: 'tip',
      body: 'The Handover page in the admin holds the live checklist.',
      points: [
        'Tick items as they finish. Everyone sees the progress, with who did what and when.',
        'The Setup guides tab covers DNS, Meta Pixel, CAPI, and the Google tag.',
        'The Reference tab lists every environment variable by name.',
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'The site is ready to launch and the old links are covered.',
        'Create the Kader Gmail first, then move accounts one by one.',
        'Rotate keys after ownership has moved.',
        'The Handover page is the single checklist.',
      ],
      nextDeckId: 'tracking-integrations',
    },
  ],
}
