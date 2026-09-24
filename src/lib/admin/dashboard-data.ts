import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import { getVariantInventory } from '@/lib/supabase/inventory-embed'
import {
  buildCategoryById,
  enrichLinkedCategories,
  hydrateLinkedCategories,
  parseLinkedCategories,
  resolveStorefrontProductPath,
  type CategoryLookupRow,
} from '@/lib/storefront/product-path'
import {
  DASHBOARD_RANGES,
  DASHBOARD_TIME_ZONE,
  type DashboardMetricKey,
  type DashboardRangeDays,
  type DashboardSeries,
} from './dashboard-shared'

export type StockState = 'in-stock' | 'low-stock' | 'out-of-stock'

export type DashboardProductRow = {
  id: string
  title: string
  status: 'published' | 'draft'
  imageUrl: string | null
  quantity: number
  stock: StockState
  priceCents: number | null
  currency: string
  storefrontHref: string
}

export type DashboardOrderRow = {
  id: string
  customer: string
  reference: string | null
  placedAt: string
  fulfillmentStatus: string | null
  total: number
  currency: string
}

export type DashboardCategoryRow = {
  name: string
  views: number
  share: number
  imageUrl: string | null
}

export type DashboardData = {
  rangeDays: DashboardRangeDays
  rangeLabel: string
  dayLabels: string[]
  stats: {
    totalProducts: number
    publishedProducts: number
    orders: number
    revenue: number
    productViews: number
    addToCarts: number
  } | null
  series: DashboardSeries[]
  topCategories: DashboardCategoryRow[] | null
  recentProducts: DashboardProductRow[] | null
  recentOrders: DashboardOrderRow[] | null
}

const DAY_MS = 24 * 60 * 60 * 1000
const PAGE_SIZE = 1000
const MAX_EVENT_ROWS = 50_000
const DEFAULT_LOW_STOCK_THRESHOLD = 5
const TRACKED_EVENTS = ['product_view', 'pageview', 'add_to_cart'] as const

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: DASHBOARD_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const dayLabelFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: DASHBOARD_TIME_ZONE,
  month: 'short',
  day: 'numeric',
})
const rangeLabelFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: DASHBOARD_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function parseRangeDays(value: string | string[] | undefined): DashboardRangeDays {
  const n = Number(Array.isArray(value) ? value[0] : value)
  return (DASHBOARD_RANGES as readonly number[]).includes(n) ? (n as DashboardRangeDays) : 30
}

function toAmount(value: number | string | null | undefined): number {
  const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? 0))
  return Number.isFinite(n) ? n : 0
}

function stockState(quantity: number, threshold: number): StockState {
  if (quantity <= 0) return 'out-of-stock'
  if (quantity <= threshold) return 'low-stock'
  return 'in-stock'
}

type PagedResult<T> = PromiseLike<{ data: T[] | null; error: unknown }>

/** PostgREST caps each response, so walk the range until a short page comes back. */
async function fetchAllRows<T>(page: (from: number, to: number) => PagedResult<T>): Promise<T[] | null> {
  const rows: T[] = []
  for (let from = 0; from < MAX_EVENT_ROWS; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    if (error) {
      console.error('Dashboard paged query:', error)
      return null
    }
    const batch = data ?? []
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }
  return rows
}

function sortedByCreated<T extends { created_at: string }>(rows: T[] | null | undefined): T[] {
  return [...(rows ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
}

function firstImage(images: { file_path: string; sort_order: number | null }[] | null | undefined): string | null {
  const sorted = [...(images ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  return sorted[0]?.file_path ?? null
}

type RawRecentProduct = {
  id: string
  title: string
  slug: string
  status: string
  product_categories: unknown
  product_images: { file_path: string; sort_order: number | null }[] | null
  variants: {
    created_at: string
    prices: { amount_cents: number; currency: string | null }[] | null
    inventory: unknown
  }[] | null
}

function mapRecentProduct(p: RawRecentProduct, categoryById: Map<string, CategoryLookupRow>): DashboardProductRow {
  const cats = enrichLinkedCategories(
    hydrateLinkedCategories(parseLinkedCategories(p.product_categories), categoryById),
    categoryById
  )
  const v0 = sortedByCreated(p.variants)[0]
  const inventory = getVariantInventory(v0?.inventory)
  const quantity = Number(inventory?.quantity ?? 0)
  const threshold = inventory?.low_stock_threshold ?? DEFAULT_LOW_STOCK_THRESHOLD
  const price = v0?.prices?.[0]

  return {
    id: p.id,
    title: p.title,
    status: p.status === 'published' ? 'published' : 'draft',
    imageUrl: firstImage(p.product_images),
    quantity,
    stock: stockState(quantity, threshold),
    priceCents: price?.amount_cents ?? null,
    currency: price?.currency || 'USD',
    storefrontHref: resolveStorefrontProductPath(p.slug, cats),
  }
}

type RawEvent = { event_type: string; created_at: string; product_category: string | null }

function categoryIdsByName(rows: CategoryLookupRow[]): Map<string, string[]> {
  const byName = new Map<string, string[]>()
  for (const row of rows) {
    const ids = [row.id, ...rows.filter((c) => c.parent_id === row.id).map((c) => c.id)]
    byName.set(row.name.trim().toLowerCase(), ids)
    byName.set(row.slug.trim().toLowerCase(), ids)
  }
  return byName
}

async function loadCategoryImages(
  supabase: SupabaseClient,
  names: string[],
  lookupRows: CategoryLookupRow[]
): Promise<Map<string, string | null>> {
  const idsByName = categoryIdsByName(lookupRows)
  const wanted = new Map(names.map((name) => [name, idsByName.get(name.trim().toLowerCase()) ?? []]))
  const allIds = [...new Set([...wanted.values()].flat())]
  const images = new Map<string, string | null>(names.map((n) => [n, null]))
  if (allIds.length === 0) return images

  const { data, error } = await supabase
    .from('product_categories')
    .select('category_id, products!inner ( status, product_images ( file_path, sort_order ) )')
    .in('category_id', allIds)
    .eq('products.status', 'published')
    .limit(400)

  if (error) {
    console.error('Dashboard category images:', error)
    return images
  }

  const imageByCategoryId = new Map<string, string>()
  for (const row of (data ?? []) as { category_id: string; products: unknown }[]) {
    if (imageByCategoryId.has(row.category_id)) continue
    const product = (Array.isArray(row.products) ? row.products[0] : row.products) as
      | { product_images: { file_path: string; sort_order: number | null }[] | null }
      | undefined
    const url = firstImage(product?.product_images)
    if (url) imageByCategoryId.set(row.category_id, url)
  }

  for (const [name, ids] of wanted) {
    const hit = ids.map((id) => imageByCategoryId.get(id)).find(Boolean)
    images.set(name, hit ?? null)
  }
  return images
}

export async function loadDashboardData(
  supabase: SupabaseClient,
  rangeDays: DashboardRangeDays
): Promise<DashboardData> {
  const now = new Date()
  const since = new Date(now.getTime() - rangeDays * DAY_MS)
  const previousSince = new Date(since.getTime() - rangeDays * DAY_MS)

  const dayDates = Array.from({ length: rangeDays }, (_, i) => new Date(now.getTime() - (rangeDays - 1 - i) * DAY_MS))
  const dayKeys = dayDates.map((d) => dayKeyFormat.format(d))
  const dayIndex = new Map(dayKeys.map((k, i) => [k, i]))

  const previousEventCount = (eventType: string) =>
    supabase
      .from('analytics_events')
      .select('*', { count: 'exact', head: true })
      .eq('event_type', eventType)
      .gte('created_at', previousSince.toISOString())
      .lt('created_at', since.toISOString())

  const [
    lookupRows,
    totalProductsRes,
    publishedProductsRes,
    events,
    previousProductViews,
    previousPageviews,
    previousAddToCarts,
    paidOrdersRes,
    previousOrdersRes,
    recentProductsRes,
    recentOrdersRes,
  ] = await Promise.all([
    fetchCategoryLookupRows(supabase),
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    fetchAllRows<RawEvent>((from, to) =>
      supabase
        .from('analytics_events')
        .select('event_type, created_at, product_category')
        .in('event_type', [...TRACKED_EVENTS])
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: true })
        .range(from, to)
    ),
    previousEventCount('product_view'),
    previousEventCount('pageview'),
    previousEventCount('add_to_cart'),
    supabase
      .from('orders')
      .select('total_amount, paid_at')
      .eq('status', 'paid')
      .gte('paid_at', since.toISOString()),
    supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'paid')
      .gte('paid_at', previousSince.toISOString())
      .lt('paid_at', since.toISOString()),
    supabase
      .from('products')
      .select(`
        id,
        title,
        slug,
        status,
        product_categories ( categories ( id, name, slug ) ),
        product_images ( file_path, sort_order ),
        variants (
          created_at,
          prices ( amount_cents, currency ),
          inventory ( quantity, low_stock_threshold )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('orders')
      .select('id, square_order_id, customer_name, customer_email, total_amount, currency, fulfillment_status, paid_at, created_at')
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const buckets: Record<DashboardMetricKey, number[]> = {
    product_view: new Array(rangeDays).fill(0),
    pageview: new Array(rangeDays).fill(0),
    add_to_cart: new Array(rangeDays).fill(0),
    orders: new Array(rangeDays).fill(0),
  }
  const categoryViews = new Map<string, number>()

  for (const event of events ?? []) {
    const i = dayIndex.get(dayKeyFormat.format(new Date(event.created_at)))
    const key = event.event_type as DashboardMetricKey
    if (i !== undefined && key in buckets) buckets[key][i] += 1
    if (event.event_type === 'product_view') {
      const name = event.product_category?.trim()
      if (name && name.toLowerCase() !== 'unknown') {
        categoryViews.set(name, (categoryViews.get(name) ?? 0) + 1)
      }
    }
  }

  const paidOrders = paidOrdersRes.data ?? []
  for (const order of paidOrders) {
    if (!order.paid_at) continue
    const i = dayIndex.get(dayKeyFormat.format(new Date(order.paid_at)))
    if (i !== undefined) buckets.orders[i] += 1
  }

  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

  const series: DashboardSeries[] = [
    { key: 'product_view', label: 'Product views', total: sum(buckets.product_view), previousTotal: previousProductViews.count ?? 0, points: buckets.product_view },
    { key: 'pageview', label: 'Page views', total: sum(buckets.pageview), previousTotal: previousPageviews.count ?? 0, points: buckets.pageview },
    { key: 'add_to_cart', label: 'Add to cart', total: sum(buckets.add_to_cart), previousTotal: previousAddToCarts.count ?? 0, points: buckets.add_to_cart },
    { key: 'orders', label: 'Orders', total: sum(buckets.orders), previousTotal: previousOrdersRes.count ?? 0, points: buckets.orders },
  ]

  const statsFailed =
    events === null ||
    [totalProductsRes, publishedProductsRes, paidOrdersRes].some((res) => res.error)

  let topCategories: DashboardCategoryRow[] | null = null
  if (events !== null) {
    const totalCategorized = sum([...categoryViews.values()])
    const top = [...categoryViews.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const images = await loadCategoryImages(supabase, top.map(([name]) => name), lookupRows)
    topCategories = top.map(([name, views]) => ({
      name,
      views,
      share: totalCategorized > 0 ? Math.round((views / totalCategorized) * 100) : 0,
      imageUrl: images.get(name) ?? null,
    }))
  }

  const categoryById = buildCategoryById(lookupRows)

  return {
    rangeDays,
    rangeLabel: `${rangeLabelFormat.format(dayDates[0])} – ${rangeLabelFormat.format(now)}`,
    dayLabels: dayDates.map((d) => dayLabelFormat.format(d)),
    stats: statsFailed
      ? null
      : {
          totalProducts: totalProductsRes.count ?? 0,
          publishedProducts: publishedProductsRes.count ?? 0,
          orders: paidOrders.length,
          revenue: paidOrders.reduce((total, o) => total + toAmount(o.total_amount), 0),
          productViews: series[0].total,
          addToCarts: series[2].total,
        },
    series,
    topCategories,
    recentProducts: recentProductsRes.error
      ? null
      : ((recentProductsRes.data ?? []) as RawRecentProduct[]).map((p) => mapRecentProduct(p, categoryById)),
    recentOrders: recentOrdersRes.error
      ? null
      : (recentOrdersRes.data ?? []).map((o) => ({
          id: o.id,
          customer: o.customer_name || o.customer_email || 'Guest checkout',
          reference: o.square_order_id ? o.square_order_id.slice(-6) : null,
          placedAt: o.paid_at ?? o.created_at,
          fulfillmentStatus: o.fulfillment_status,
          total: toAmount(o.total_amount),
          currency: o.currency || 'USD',
        })),
  }
}
