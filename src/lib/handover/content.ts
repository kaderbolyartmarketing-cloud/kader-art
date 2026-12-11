import type {
  AccountTransfer,
  ChecklistGroup,
  EnvVarReference,
  Guide,
} from './types'

export const HANDOVER_AS_OF = 'Dec 11, 2026'

export const PRODUCTION_URL = 'https://www.kaderboly.art'

export const CHECKLIST_GROUPS: ChecklistGroup[] = [
  {
    id: 'verification',
    title: 'Verification and documentation',
    description: 'Jimmy confirms the build is ready before anything is handed over.',
    items: [
      {
        id: 'verify-everything',
        owner: 'jimmy',
        title: 'Double-check everything end to end',
        detail:
          'Redirects, sitemap, rich results, Merchant Center feed report, Events Manager dedupe, GA4 DebugView, a Mailchimp abandoned-cart test, and the Square webhook URL.',
      },
      {
        id: 'social-shopping-research',
        owner: 'jimmy',
        title: 'Finalize social shopping research',
        detail:
          'Confirm what Facebook/Instagram shopping needs from product pages (the product structured data and feed are already in place).',
      },
      {
        id: 'handoff-checklist',
        owner: 'jimmy',
        title: 'Create the handoff checklist',
        detail: 'This page is the checklist. Tick it once the content here is final.',
      },
    ],
  },
  {
    id: 'ownership',
    title: 'Account ownership',
    description:
      'JW creates one Kader-owned Gmail first. Every service below is then moved to it. Steps are on the Account transfer tab.',
    items: [
      {
        id: 'kader-gmail',
        owner: 'jw',
        title: 'Create the dedicated Kader Gmail account',
        detail:
          'A mailbox the Kader team controls, not a personal address. Turn on 2-step verification and store the recovery codes with the business owner.',
      },
      { id: 'transfer-mailchimp', owner: 'jw', title: 'Transfer Mailchimp' },
      { id: 'transfer-gsc', owner: 'jw', title: 'Transfer Google Search Console' },
      { id: 'transfer-ga4', owner: 'jw', title: 'Transfer Google Analytics (GA4)' },
      { id: 'transfer-cloudflare', owner: 'jw', title: 'Transfer Cloudflare (hosting and DNS)' },
      { id: 'transfer-supabase', owner: 'jw', title: 'Transfer Supabase' },
      { id: 'transfer-github', owner: 'jw', title: 'Transfer GitHub' },
      { id: 'transfer-resend', owner: 'jw', title: 'Transfer Resend (order emails)' },
      {
        id: 'transfer-others',
        owner: 'jw',
        title: 'Confirm the remaining accounts',
        detail:
          'Meta Business portfolio, Google Merchant Center, Square, Prodigi, and the domain registrar all need a Kader-owned login too.',
      },
    ],
  },
  {
    id: 'launch',
    title: 'Launch carry-over',
    description: 'Open items from the launch readiness review.',
    items: [
      {
        id: 'dns-cutover',
        owner: 'jimmy',
        title: 'Point kaderboly.art at Cloudflare (DNS and hosting)',
        detail:
          'Done Dec 11, 2026: the nameservers are Cloudflare\'s and the Worker serves kaderboly.art and www.kaderboly.art. See the Domain and DNS guide.',
      },
      {
        id: 'site-url-env',
        owner: 'jimmy',
        title: 'Set NEXT_PUBLIC_SITE_URL in Cloudflare and redeploy',
        detail: `Value: ${PRODUCTION_URL}. Set it as both a build variable and a runtime variable.`,
      },
      {
        id: 'cloudflare-git-deploys',
        owner: 'jimmy',
        title: 'Confirm deploys from GitHub work on Cloudflare',
        detail:
          'A push to main should build and deploy the Worker on its own. Until a build from GitHub succeeds, the live version is a manual upload.',
      },
      {
        id: 'cloudflare-limits',
        owner: 'jimmy',
        title: 'Watch the Cloudflare free-plan limits for the first week',
        detail:
          'Check Worker metrics for error 1102 (CPU time) and the image transformation count. See the Hosting on Cloudflare guide for the Workers Paid fallback.',
      },
      {
        id: 'capi-token',
        owner: 'jimmy',
        title: 'Enter the new Meta CAPI token in Settings',
        detail: 'Settings, Tracking & Analytics. Clear the test event code once testing is finished.',
        link: { label: 'Open Settings', href: '/admin/settings' },
      },
      {
        id: 'ga4-delivery',
        owner: 'jimmy',
        title: 'Choose one GA4 delivery method',
        detail: 'Google Tag Manager or the custom HTML snippet, never both.',
      },
      {
        id: 'square-webhook',
        owner: 'jimmy',
        title: 'Point the Square webhook at the new domain',
        detail: `${PRODUCTION_URL}/api/webhooks/square`,
      },
      {
        id: 'merchant-center',
        owner: 'jw',
        title: 'Re-verify and re-claim kaderboly.art in Merchant Center',
        detail: `Then switch the product feed source to ${PRODUCTION_URL}/feeds/google-merchant.xml`,
      },
      {
        id: 'mailchimp-abandoned-cart',
        owner: 'jw',
        title: 'Build the abandoned-cart automation in Mailchimp',
        detail:
          'The site pushes abandoned carts into Mailchimp as ecommerce carts. It does not send campaigns, so the email automation has to be built in Mailchimp.',
      },
      {
        id: 'rotate-secrets',
        owner: 'jimmy',
        title: 'Rotate credentials after the transfer',
        detail: 'See the Rotate credentials guide. Do this once every account has moved.',
      },
    ],
  },
  {
    id: 'training',
    title: 'Training',
    description: 'Getting the Kader team comfortable adding and managing products.',
    items: [
      {
        id: 'train-team',
        owner: 'jimmy',
        title: 'Train the Kader team on adding products',
        link: { label: 'Add a product', href: '/admin/products/new' },
      },
      {
        id: 'training-slideshow',
        owner: 'jimmy',
        title: 'Build the slide-show training into the admin',
        detail:
          'Replayable decks the team can watch without Jimmy: adding products and prints, orders, emails, content, and the handover demo.',
        link: { label: 'Training slide shows', href: '/admin/help/training' },
      },
    ],
  },
  {
    id: 'wrap-up',
    title: 'Wrap-up',
    items: [
      {
        id: 'cancel-squarespace',
        owner: 'jw',
        title: 'Cancel the Squarespace subscription, one month after launch',
        detail:
          'The domain is managed in the Squarespace account and expires 2027-07-30. Keep it renewed there, or transfer it out, before you cancel the website plan. DNS is hosted at Cloudflare, not Squarespace, so cancelling the plan does not affect the site.',
      },
      {
        id: 'retire-netlify',
        owner: 'jimmy',
        title: 'Turn off the old Netlify site after a week on Cloudflare',
        detail:
          'It no longer serves kaderboly.art. Keep it until Cloudflare has run cleanly, then delete the site or remove the GitHub link so it stops building.',
      },
    ],
  },
]

export const GUIDES: Guide[] = [
  {
    id: 'dns',
    title: 'Domain and DNS: kaderboly.art on Cloudflare',
    summary:
      'The domain is registered through Squarespace, but its nameservers point to Cloudflare, so DNS is edited in Cloudflare. The Cloudflare Worker that runs the site is attached to kaderboly.art and www.kaderboly.art as custom domains.',
    warnings: [
      'Do not edit DNS in Squarespace. Its DNS Settings page is inactive while the nameservers point to Cloudflare.',
      'Do not delete the email records in Cloudflare: `_dmarc`, `resend._domainkey.updates`, and the `send.updates` MX and TXT records. Resend email delivery depends on them. Keep them DNS only (grey cloud).',
      'The domain registration stays in the Squarespace account (registrar of record: Tucows) and expires 2027-07-30. Keep it renewed, or transfer it out, before cancelling the Squarespace plan.',
    ],
    sections: [
      {
        heading: 'How it is set up (December 2026)',
        steps: [
          'Squarespace, Domains, kaderboly.art, DNS, Domain Nameservers: set to the two Cloudflare nameservers, `arushi.ns.cloudflare.com` and `remy.ns.cloudflare.com`.',
          'Cloudflare, the `kaderboly.art` zone, DNS, Records: holds every DNS record. This is the only place to edit them.',
          'Cloudflare, Workers & Pages, the `kader-art-staging` Worker, Settings, Domains & Routes: attaches `kaderboly.art` and `www.kaderboly.art` to the site. Cloudflare manages the website records for those names, so do not add `A` or `CNAME` records for them by hand.',
          'The Worker is still named `kader-art-staging` because it began as a test. Workers cannot be renamed in place, and visitors never see the name.',
          '`test.kaderboly.art` also points at the same Worker. Remove it from Domains & Routes when it is no longer needed.',
        ],
      },
      {
        heading: 'Records that must stay',
        steps: [
          '`_dmarc` TXT: `v=DMARC1; p=none;`',
          '`send.updates` MX: `10 feedback-smtp.us-east-1.amazonses.com`',
          '`send.updates` TXT: `v=spf1 include:amazonses.com ~all`',
          '`resend._domainkey.updates` TXT: the Resend DKIM key. Copy the exact value from the domain page in Resend if it ever needs recreating.',
          'All four must show DNS only. Cloudflare cannot proxy email records.',
        ],
      },
      {
        heading: 'Checks',
        steps: [
          'Check propagation with `dig NS kaderboly.art`. It should list the two Cloudflare nameservers.',
          'Open both `https://kaderboly.art` and `https://www.kaderboly.art`. Both load with a padlock. Cloudflare issues and renews the certificates for custom domains automatically.',
          `The site's canonical URL is ${PRODUCTION_URL}. Search engines and the product feed use that address.`,
          'Test an old Squarespace URL, for example `curl -I https://www.kaderboly.art/shop/p/<slug>`. It should return a `301` to the new `/artwork/...` page.',
        ],
      },
      {
        heading: 'Changing DNS in future',
        steps: [
          'Add, edit, or delete records in Cloudflare, DNS, Records. Changes take effect within minutes.',
          'To move DNS to another provider, create every record there first, then change the nameservers in Squarespace (Domains, DNS, Domain Nameservers). If the page shows only a "Use Squarespace nameservers" button, click it first, then choose "Use custom nameservers" and enter the new ones.',
          'Between the two changes the domain briefly answers from Squarespace\'s defaults, so do both in one sitting and only after the new provider has all the records.',
        ],
      },
      {
        heading: 'Google Search Console',
        steps: [
          'There is no `google-site-verification` TXT record on the domain today, so Search Console is not verified through DNS. In Search Console, Settings, Ownership verification, check which method is used.',
          'If it is an HTML tag, an HTML file, or the Squarespace connection, it will stop working once the site moves. Add a Domain property and verify it with the TXT record Google gives you, added in Cloudflare DNS. Keep that record permanently.',
          `Optional: in Search Console, Sitemaps, submit \`${PRODUCTION_URL}/sitemap.xml\`.`,
        ],
      },
      {
        heading: 'After DNS is live',
        steps: [
          `In Cloudflare, set \`NEXT_PUBLIC_SITE_URL\` to \`${PRODUCTION_URL}\` as both a build variable and a runtime variable, then deploy. See the Hosting on Cloudflare guide.`,
          `Update the Square webhook URL to \`${PRODUCTION_URL}/api/webhooks/square\`.`,
        ],
      },
    ],
    links: [
      {
        label: 'Cloudflare: Workers custom domains',
        href: 'https://developers.cloudflare.com/workers/configuration/routing/custom-domains/',
        external: true,
      },
      {
        label: 'Squarespace: change a domain\'s nameservers',
        href: 'https://support.squarespace.com/hc/en-us/sections/30802720512269-DNS-records-nameservers',
        external: true,
      },
      {
        label: 'Search Console: verify a domain',
        href: 'https://support.google.com/webmasters/answer/9008080',
        external: true,
      },
    ],
  },
  {
    id: 'cloudflare',
    title: 'Hosting on Cloudflare Workers',
    summary:
      'The site runs as a Cloudflare Worker built from the GitHub repository with the OpenNext adapter. Cloudflare also serves DNS, certificates, and image optimization. There is no separate hosting bill while the free-plan limits hold.',
    warnings: [
      'Variables are set in two places: Build and Runtime. `NEXT_PUBLIC_*` values are baked into the site when it is built, so changing one needs a new build, not only a saved variable.',
      'Free-plan limits apply. If visitors see Cloudflare error 1102 (CPU time exceeded) or images stop resizing, the Workers Paid plan is the fix. Check Cloudflare\'s pricing page for the current limits.',
    ],
    sections: [
      {
        heading: 'How a change reaches the site',
        steps: [
          'Code lives in GitHub, repository `kaderbolyartmarketing-cloud/kader-art`.',
          'Cloudflare, Workers & Pages, the `kader-art-staging` Worker, Settings, Build, is connected to that repository and its `main` branch. A push to `main` starts a build.',
          'Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx opennextjs-cloudflare deploy`. The Node version comes from `.nvmrc` in the repository.',
          'Watch progress under the Worker\'s Deployments or Builds tab. A failed build leaves the previous version live.',
          'To go back to an earlier version, open Deployments and roll back to it.',
        ],
      },
      {
        heading: 'Environment variables',
        steps: [
          'Names are on the Reference tab. Values are never shown there, so keep them in the owner\'s password manager.',
          'Worker, Settings, Build, Variables and secrets: set every variable here, because the build reads them. This includes all `NEXT_PUBLIC_*` values.',
          'Worker, Settings, Variables and secrets: set the same names here for the running site. Use the Secret type for keys and tokens, such as `SUPABASE_SECRET_KEY`, `SQUARE_ACCESS_TOKEN`, `SQUARE_WEBHOOK_SECRET`, `MAILCHIMP_API_KEY`, and `RESEND_API_KEY`.',
          'After changing a variable, start a new build so the site picks it up. Pushing any commit to `main` does this.',
          'Do not deploy from a laptop with `wrangler deploy` without checking this first. It can replace dashboard variables with the ones in `wrangler.jsonc`. The file sets `keep_vars` to protect them, but a fresh build from GitHub is safer.',
        ],
      },
      {
        heading: 'Logs and monitoring',
        steps: [
          'Worker, Observability or Logs: shows requests and errors from the running site. Use it for server messages such as `facebook_capi_http_400`.',
          'Worker, Metrics: shows requests and errors over time. Look for error spikes, in particular error 1102.',
          'Cloudflare, Analytics: shows visits to the domain.',
        ],
      },
      {
        heading: 'Free-plan limits to watch',
        steps: [
          'Workers Free: 100,000 requests a day and 10 ms of CPU time per request. Nearly every page is rendered on request, so a busy day or a heavy page can hit this.',
          'Image optimization: 5,000 unique image transformations a month on the free Images plan. Each image in each size counts once a month. Past the limit, new sizes fail.',
          'If either limit is hit, switch the account to Workers Paid (billing under the account, not the Worker).',
        ],
      },
      {
        heading: 'Running it locally',
        steps: [
          'Use Node 22.15 or newer (24 recommended). `npm install`, then `npm run dev` for day-to-day work.',
          '`npm run preview` builds the Cloudflare version and runs it locally. It is the closest check before pushing.',
          '`npm run deploy` builds and uploads from your machine after `npx wrangler login`. Treat it as a last resort.',
        ],
      },
    ],
    links: [
      { label: 'Cloudflare dashboard', href: 'https://dash.cloudflare.com/', external: true },
      { label: 'OpenNext for Cloudflare', href: 'https://opennext.js.org/cloudflare', external: true },
      { label: 'Workers limits', href: 'https://developers.cloudflare.com/workers/platform/limits/', external: true },
    ],
  },
  {
    id: 'meta-pixel',
    title: 'Meta Pixel',
    summary:
      'The site loads the Pixel on every public page once a Pixel ID is saved in Settings. No code change is needed.',
    warnings: [
      'Do not paste Meta\'s base-code snippet into the Custom HTML box as well. Two Pixels send double PageViews.',
      'The Pixel script loads on every public page. The cookie banner currently gates only the first-party analytics events, not the Pixel itself.',
    ],
    sections: [
      {
        heading: 'Create or find the Pixel',
        steps: [
          'Open Meta Events Manager, then Connect data sources, then Web, then Meta Pixel. Name it "Kader Boly Art".',
          'Choose the manual setup, not a partner integration. The site already contains the code.',
          'In Events Manager, Data sources, Settings, copy the Pixel ID (15 to 16 digits).',
        ],
      },
      {
        heading: 'Turn it on in the site',
        steps: [
          'Admin, Settings, Tracking & Analytics, paste the number into Facebook Pixel ID, then Save. Only super admins can edit this.',
          'The Pixel reads the ID on page load, so reload a public page after saving.',
        ],
      },
      {
        heading: 'Check that it fires',
        steps: [
          'Install the Meta Pixel Helper Chrome extension and visit the live site.',
          'Expect `PageView` everywhere, `ViewContent` on a product page, `AddToCart` after adding an item, `InitiateCheckout` at checkout, and `Purchase` after an order.',
          'In Events Manager, Test events, enter the site URL and repeat the steps above to see them arrive.',
        ],
      },
      {
        heading: 'Verify the domain',
        steps: [
          'Meta Business Settings, Brand Safety, Domains, add `kaderboly.art`, and verify it with the DNS TXT record Meta provides, added in Cloudflare DNS. None exists today. Keep that record permanently.',
          'This is needed for reliable conversion measurement on iOS.',
        ],
      },
      {
        heading: 'Ownership',
        steps: [
          'The Pixel belongs to a Business portfolio. Business Settings, Users, People, add the Kader Gmail as an Admin, then confirm the Pixel is assigned to it under Data sources.',
        ],
      },
    ],
    links: [
      { label: 'Events Manager', href: 'https://business.facebook.com/events_manager2', external: true },
      { label: 'Meta Pixel Helper', href: 'https://developers.facebook.com/docs/meta-pixel/support', external: true },
    ],
  },
  {
    id: 'meta-capi',
    title: 'Facebook Conversions API (CAPI)',
    summary:
      'Sends Purchase and other events from the server so tracking survives ad blockers and iOS limits. Browser and server events share one event id so Meta counts each only once.',
    warnings: [
      'Treat the access token like a password. Keep it in a password manager, never in chat or email.',
      'Events sent with a test event code do not count toward ad optimization. Clear the code when testing ends.',
    ],
    sections: [
      {
        heading: 'Generate the token',
        steps: [
          'The Pixel ID must already be saved in Settings (see Meta Pixel).',
          'Events Manager, pick the Pixel, Settings, Conversions API, then Generate access token. Copy it right away, since Meta only shows it once.',
          'For a handover, a token created by a system user (Business Settings, Users, System users) is sturdier than a personal one, because it does not break when a person leaves the business.',
        ],
      },
      {
        heading: 'Save it in the site',
        steps: [
          'Admin, Settings, Tracking & Analytics, paste it into Facebook Conversions API access token, then Save.',
          'It is used on the server only and is never sent to the browser.',
        ],
      },
      {
        heading: 'Test it',
        steps: [
          'Events Manager, Test events, copy the `TEST...` code and save it in Facebook CAPI test event code.',
          'Place a test order and watch the Test events tab. Events from the server are labelled Server, and browser ones are labelled Browser.',
          'Purchase is sent when Square calls the webhook. If it never appears, check that the Square webhook URL points to the live domain and that `SQUARE_WEBHOOK_SECRET` is set.',
          'Remove the test event code and save when finished.',
        ],
      },
      {
        heading: 'Confirm deduplication',
        steps: [
          'Events Manager, Overview. Events should show as received from both Browser and Server with deduplication, not as doubled counts.',
          'Look at Event match quality for Purchase. It improves because the site forwards the `fbp`/`fbc` cookies and hashed customer details.',
        ],
      },
      {
        heading: 'If server events stop',
        steps: [
          'Check for an empty, expired, or revoked token. Generate a new one and save it in Settings.',
          'Check that the Pixel ID in Settings matches the dataset the token belongs to.',
          'Check the Cloudflare Worker logs (Worker, Observability) for messages containing `facebook_capi`, for example `facebook_capi_http_400` or `facebook_capi_not_configured`.',
        ],
      },
    ],
    links: [
      {
        label: 'Meta: Conversions API setup',
        href: 'https://developers.facebook.com/docs/marketing-api/conversions-api/get-started',
        external: true,
      },
    ],
  },
  {
    id: 'google-tag',
    title: 'Google Analytics and the Google tag (Pixel ID)',
    summary:
      'Google calls its pixel the Google tag. The IDs are the GA4 Measurement ID (`G-R8MERRWQKV`), an optional Tag Manager container (`GTM-...`), and later a Google Ads ID (`AW-...`).',
    warnings: [
      'Use exactly one delivery method. A GTM container plus a pasted gtag snippet, each sending GA4 data, counts every visit twice.',
    ],
    sections: [
      {
        heading: 'Option A: Google Tag Manager',
        steps: [
          'Admin, Settings, Tracking & Analytics, enter the container ID in Google Tag Manager container ID, then Save.',
          'In Tag Manager, add a GA4 Configuration tag with the Measurement ID. The site pushes its ecommerce events into the dataLayer for GTM to pick up.',
          'Publish the container.',
        ],
      },
      {
        heading: 'Option B: paste the Google tag snippet',
        steps: [
          'Leave the GTM field blank.',
          'Paste the agency\'s Google tag snippet (the one containing `G-R8MERRWQKV`) into Custom HTML on the same Settings tab, then Save.',
          'The site detects that no GTM container is present and sends ecommerce events (including `purchase`) with `gtag()` itself.',
        ],
      },
      {
        heading: 'Check it',
        steps: [
          'GA4, Admin, DebugView, or Reports, Realtime. Browse the live site and confirm page views arrive.',
          'Add a product to the cart and place a test order. `add_to_cart`, `begin_checkout`, and `purchase` should appear once each.',
        ],
      },
      {
        heading: 'Google Ads (when reactivated)',
        steps: [
          'Add the Google Ads conversion tag (`AW-...`) in Tag Manager or in the same Custom HTML box.',
          'GA4, Admin, Product links, Google Ads links, to share audiences and conversions.',
        ],
      },
      {
        heading: 'Ownership',
        steps: [
          'GA4, Admin, Account access management, add the Kader Gmail as an Administrator on the account, then remove the agency users once everything works.',
        ],
      },
    ],
    links: [
      { label: 'Google Analytics', href: 'https://analytics.google.com/', external: true },
      { label: 'Google Tag Manager', href: 'https://tagmanager.google.com/', external: true },
    ],
  },
  {
    id: 'rotate',
    title: 'Rotate credentials after the transfer',
    summary:
      'People outside the business have seen these keys during the build. Once every account is Kader-owned, replace them.',
    sections: [
      {
        heading: 'For each credential',
        steps: [
          'Create the new key or token in the service, signed in as the Kader account.',
          'Cloudflare, the Worker, Settings: replace the value in both Build, Variables and secrets, and Variables and secrets (names are on the Reference tab). Then start a new build.',
          'Test the feature that depends on it, then delete the old key in the service.',
        ],
      },
      {
        heading: 'What to rotate',
        steps: [
          'Square access token and webhook signature key (`SQUARE_ACCESS_TOKEN`, `SQUARE_WEBHOOK_SECRET`).',
          'Mailchimp API key (`MAILCHIMP_API_KEY`). Keys belong to a user, so create it from the new owner.',
          'Resend API key (`RESEND_API_KEY`).',
          'Prodigi API key (`PRODIGI_API_KEY`).',
          'Supabase secret key (`SUPABASE_SECRET_KEY`). In Supabase, Settings, API Keys, create a new secret key, swap it into Cloudflare, then delete the old one. Unlike the retired service role key, this does not sign anyone out.',
          'Meta CAPI token, saved in Settings rather than Cloudflare.',
        ],
      },
      {
        heading: 'Remove old access',
        steps: [
          'After the training period, remove the agency and developer logins from GitHub, Cloudflare, Supabase, Mailchimp, GA4, and Meta.',
          'Open Settings, Admin Users, and remove anyone who should no longer have access.',
        ],
      },
    ],
  },
]

export const ACCOUNT_TRANSFERS: AccountTransfer[] = [
  {
    id: 'mailchimp',
    service: 'Mailchimp',
    usedFor: 'Audience, ecommerce store, abandoned-cart data',
    steps: [
      'Sign in as the current owner and go to Account & billing, then Users.',
      'Invite the Kader Gmail as an Admin, accept it, then use the Users page to make that user the account owner. If Mailchimp does not offer the option, contact Mailchimp support to move ownership.',
      'Billing and the sender domain stay with the account.',
    ],
    afterTransfer: [
      'API keys belong to a person. Create a new key as the new owner and update `MAILCHIMP_API_KEY` in Cloudflare.',
      'Confirm `MAILCHIMP_SERVER_PREFIX`, `MAILCHIMP_AUDIENCE_ID`, and `MAILCHIMP_STORE_ID` still match.',
    ],
  },
  {
    id: 'gsc',
    service: 'Google Search Console',
    usedFor: 'Search performance and sitemap',
    steps: [
      'Search Console, Settings, Users and permissions, Add user.',
      'Add the Kader Gmail with Owner permission. Owners must be verified. On a Domain property, the DNS TXT record verifies them automatically. Other methods (HTML tag or file) need the new owner to verify too.',
      'Remove the old owners last.',
    ],
    afterTransfer: ['Once the Domain property exists, keep its Google verification TXT record in DNS permanently. None exists today.'],
  },
  {
    id: 'ga4',
    service: 'Google Analytics (GA4)',
    usedFor: 'Traffic and ecommerce reporting, Measurement ID `G-R8MERRWQKV`',
    steps: [
      'GA4, Admin, Account access management, Add users.',
      'Add the Kader Gmail with the Administrator role on the account, then remove the old users.',
    ],
    afterTransfer: ['The Measurement ID does not change, so nothing else needs updating.'],
  },
  {
    id: 'cloudflare',
    service: 'Cloudflare',
    usedFor: 'Hosting (the Worker), deploys, environment variables, DNS, certificates, and image optimization',
    steps: [
      'The account was created with `kaderbolyartmarketing@gmail.com`. Confirm that mailbox belongs to the Kader team, and that 2-step verification is on.',
      'If the Kader Gmail is a different address, go to Manage Account, Members, and invite it as Super Administrator. Accept the invitation, then remove the old members.',
      'Add the billing details under Billing if the account ever moves to Workers Paid. Nothing is billed on the free plan.',
      'Store the recovery codes with the business owner.',
    ],
    afterTransfer: [
      'Check the Worker, Settings, Build, Git repository connection still works. It uses the Cloudflare GitHub app, which must be authorized on the GitHub account that owns the repository.',
      'Environment variables, domains, and the DNS zone stay with the account. The nameservers in Squarespace do not change.',
      'Revoke any API tokens and Wrangler logins the developer created. Look under My Profile, API Tokens, and the authorized applications list.',
    ],
  },
  {
    id: 'supabase',
    service: 'Supabase',
    usedFor: 'Database, authentication, product image storage',
    steps: [
      'If the project lives in a personal organization, create an organization for Kader first.',
      'Project settings, General, Transfer project, then pick the Kader organization.',
      'Organization settings, Team, invite the Kader Gmail as Owner, then demote or remove the old members.',
    ],
    afterTransfer: [
      'Project URL and keys do not change, so the Cloudflare variables keep working.',
      'Check that the paid plan and billing sit on the Kader organization.',
    ],
  },
  {
    id: 'github',
    service: 'GitHub',
    usedFor: 'Source code (`kaderbolyartmarketing-cloud/kader-art`)',
    steps: [
      'Create a GitHub account for the Kader Gmail, and ideally a Kader organization.',
      'Repository, Settings, Danger Zone, Transfer ownership, and enter the new account or organization.',
      'Accept the transfer as the new owner. GitHub redirects the old URL to the new one.',
    ],
    afterTransfer: [
      'In Cloudflare, reconnect the repository (the Worker, Settings, Build, Git repository) and authorize the Cloudflare GitHub app on the new owner.',
      'Update the `origin` remote on any local clone: `git remote set-url origin <new-url>`.',
    ],
  },
  {
    id: 'resend',
    service: 'Resend',
    usedFor: 'Order confirmation and notification emails from `updates.kaderboly.art`',
    steps: [
      'Create a Resend account with the Kader Gmail.',
      'Add the sending domain `updates.kaderboly.art` and add the SPF and DKIM DNS records Resend lists. Verify it.',
      'Create an API key in the new account.',
    ],
    afterTransfer: [
      'Replace `RESEND_API_KEY` in Cloudflare (build and runtime) and deploy.',
      'Send a test order email, then delete the old key and the old account\'s domain.',
      '`RESEND_FROM_EMAIL` and `RESEND_FROM_NAME` stay as they are.',
    ],
  },
  {
    id: 'others',
    service: 'Other accounts to confirm',
    usedFor: 'Meta, Merchant Center, Square, Prodigi, domain registrar',
    steps: [
      'Meta: add the Kader Gmail as an Admin of the Business portfolio, and confirm it owns the Pixel, the domain, and the ad accounts.',
      'Google Merchant Center: add the Kader Gmail as an Admin under People and access.',
      'Square: confirm the account is registered to Kader. Square developer credentials are generated by whoever owns the application.',
      'Prodigi: confirm the account email and billing method are Kader\'s.',
      'Domain registrar: the domain is managed in a Squarespace account. Confirm the registrant and that login are Kader\'s. Without this, the domain itself can be lost.',
      'The old NS1 account that used to host the DNS is no longer needed. Once email and the site have run cleanly on Cloudflare, ask whoever owns it to delete the `kaderboly.art` zone.',
    ],
  },
]

export const ENV_VARS: EnvVarReference[] = [
  { name: 'NEXT_PUBLIC_SITE_URL', service: 'Site', required: true, note: `Production URL, ${PRODUCTION_URL}` },
  { name: 'NEXT_PUBLIC_SUPABASE_URL', service: 'Supabase', required: true },
  { name: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', service: 'Supabase', required: true, note: 'Publishable key (`sb_publishable_...`). Safe for the browser.' },
  { name: 'SUPABASE_SECRET_KEY', service: 'Supabase', required: true, note: 'Secret key (`sb_secret_...`). Server only. Full database access.' },
  { name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', service: 'Supabase', required: false, note: 'Legacy anon key. Only used if the publishable key is missing. Remove once the legacy keys are deactivated.' },
  { name: 'SUPABASE_SERVICE_ROLE_KEY', service: 'Supabase', required: false, note: 'Legacy service role key. Only used if the secret key is missing. Remove once the legacy keys are deactivated.' },
  { name: 'SUPABASE_PRODUCT_IMAGES_BUCKET', service: 'Supabase', required: false, note: 'Defaults to the built-in bucket name.' },
  { name: 'NEXT_PUBLIC_SQUARE_ENVIRONMENT', service: 'Square', required: true, note: '`production` for live payments.' },
  { name: 'SQUARE_ENVIRONMENT', service: 'Square', required: false },
  { name: 'NEXT_PUBLIC_SQUARE_APPLICATION_ID', service: 'Square', required: true },
  { name: 'NEXT_PUBLIC_SQUARE_LOCATION_ID', service: 'Square', required: true },
  { name: 'SQUARE_ACCESS_TOKEN', service: 'Square', required: true, note: 'Server only.' },
  { name: 'SQUARE_WEBHOOK_SECRET', service: 'Square', required: true, note: 'Signature key for the webhook subscription.' },
  { name: 'SQUARE_API_VERSION', service: 'Square', required: false },
  { name: 'MAILCHIMP_API_KEY', service: 'Mailchimp', required: true },
  { name: 'MAILCHIMP_SERVER_PREFIX', service: 'Mailchimp', required: true, note: 'The part after the dash in the API key, such as `us21`.' },
  { name: 'MAILCHIMP_AUDIENCE_ID', service: 'Mailchimp', required: true },
  { name: 'MAILCHIMP_STORE_ID', service: 'Mailchimp', required: false, note: 'Defaults to `kader-boly-art`.' },
  { name: 'RESEND_API_KEY', service: 'Resend', required: true },
  { name: 'RESEND_FROM_EMAIL', service: 'Resend', required: false, note: 'Defaults to `noreply@updates.kaderboly.art`.' },
  { name: 'RESEND_FROM_NAME', service: 'Resend', required: false, note: 'Defaults to `Kader Boly Art`.' },
  { name: 'DEFAULT_SALES_EMAIL', service: 'Notifications', required: false, note: 'Fallback recipient for sales emails.' },
  { name: 'PRODIGI_API_KEY', service: 'Prodigi', required: false, note: 'Needed for print fulfilment.' },
  { name: 'PRODIGI_ENVIRONMENT', service: 'Prodigi', required: false, note: '`sandbox` or `production`.' },
  { name: 'NEXT_PUBLIC_DOMESTIC_SHIPPING_CENTS', service: 'Checkout', required: false, note: 'Defaults to 0.' },
  { name: 'NEXT_PUBLIC_INTERNATIONAL_SHIPPING_CENTS', service: 'Checkout', required: false, note: 'Defaults to 4500.' },
]

/** Settings managed in the admin (stored in the database, not in Cloudflare variables). */
export const ADMIN_MANAGED_SETTINGS: { label: string; where: string }[] = [
  { label: 'Facebook Pixel ID', where: 'Settings, Tracking & Analytics' },
  { label: 'Facebook CAPI access token', where: 'Settings, Tracking & Analytics' },
  { label: 'Facebook CAPI test event code', where: 'Settings, Tracking & Analytics' },
  { label: 'Google Tag Manager container ID', where: 'Settings, Tracking & Analytics' },
  { label: 'Custom tracking HTML (Google tag snippet)', where: 'Settings, Tracking & Analytics' },
  { label: 'Admin users and roles', where: 'Settings, Admin Users' },
]
