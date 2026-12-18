import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { vi } from 'vitest'

const ANALYTICS_SOURCE = fs.readFileSync(path.resolve(process.cwd(), 'public/analytics.js'), 'utf8')

type Call = unknown[]

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
  }
}

export interface LoadAnalyticsOptions {
  consent?: boolean
  withGtag?: boolean
  withFbq?: boolean
  /** Query string of the page, e.g. '?kb_debug=1'. */
  search?: string
  /** Pre-set localStorage, e.g. { kb_debug: '1' }. */
  localStorage?: Record<string, string>
}

/**
 * Runs the real, shipped public/analytics.js against a minimal browser stub so tests cover what
 * visitors actually execute, not a copy of it.
 */
export function loadAnalytics(options: LoadAnalyticsOptions = {}) {
  const { consent = true, withGtag = true, withFbq = true, search = '' } = options
  const cookies = new Map<string, string>()
  if (consent) cookies.set('_kb_consent', 'true')

  const document = {
    get cookie() {
      return [...cookies].map(([k, v]) => `${k}=${v}`).join('; ')
    },
    set cookie(raw: string) {
      const [pair] = raw.split(';')
      const eq = pair.indexOf('=')
      cookies.set(pair.slice(0, eq), pair.slice(eq + 1))
    },
    referrer: '',
    title: 'Test page',
    readyState: 'complete',
    hidden: false,
    documentElement: { scrollHeight: 0 },
    addEventListener: () => {},
  }

  const fbq = vi.fn()
  const gtag = vi.fn()
  const fetchMock = vi.fn(() => Promise.resolve({ ok: true }))
  const consoleLog = vi.fn()
  const localStorage = memoryStorage(options.localStorage)
  const sessionStorage = memoryStorage()
  const window: Record<string, unknown> = {
    location: { pathname: '/artwork/prints/portraits/dreamer', search, origin: 'https://example.test' },
    history: { pushState: () => {}, replaceState: () => {} },
    screen: { width: 1280, height: 800 },
    innerHeight: 800,
    scrollY: 0,
    dataLayer: [] as Record<string, unknown>[],
    addEventListener: () => {},
    localStorage,
    sessionStorage,
    ...(withFbq ? { fbq } : {}),
    ...(withGtag ? { gtag } : {}),
  }

  const sandbox = {
    window,
    document,
    navigator: { userAgent: 'Mozilla/5.0 Chrome/150.0' },
    fetch: fetchMock,
    console: { log: consoleLog, error: () => {}, warn: () => {}, table: () => {} },
    URL,
    URLSearchParams,
    setTimeout,
    requestAnimationFrame: () => 0,
  }
  vm.runInNewContext(ANALYTICS_SOURCE, sandbox)

  // Ignore the automatic pageview fired on load; tests assert on the event they trigger.
  fbq.mockClear()
  gtag.mockClear()
  fetchMock.mockClear()
  ;(window.dataLayer as unknown[]).length = 0
  sessionStorage.removeItem('kb_debug_log')

  const api = window.KaderBolyAnalytics as {
    track: (type: string, data?: Record<string, unknown>) => void
  }
  const dataLayer = window.dataLayer as Record<string, unknown>[]
  return {
    track: api.track,
    dataLayer,
    fbq,
    gtag,
    fetchMock,
    consoleLog,
    localStorage,
    sessionStorage,
    debug: window.KaderBolyDebug as {
      enabled: () => boolean
      enable: () => string
      disable: () => string
      log: (entry: Record<string, unknown>) => void
      report: () => { conversion: string; ga4: string; meta_pixel: string; meta_event_id: string }[]
      dump: () => { channel: string; name: string; sent: boolean; eventId: string | null; consent: boolean; note: string | null }[]
      clear: () => string
    },
    fbqEvents: () => fbq.mock.calls as Call[],
    gtagEvents: () => gtag.mock.calls as Call[],
    postedPayload: () => {
      const init = (fetchMock.mock.calls as unknown as [string, { body: string }][])[0][1]
      return JSON.parse(init.body) as Record<string, unknown>
    },
  }
}
