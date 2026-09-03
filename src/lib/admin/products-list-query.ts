export type StockFilter = 'all' | 'in_stock' | 'low' | 'out'
export type StatusFilter = 'all' | 'published' | 'draft'
export type SortKey =
  | 'date_desc'
  | 'date_asc'
  | 'name_asc'
  | 'name_desc'
  | 'price_desc'
  | 'price_asc'
  | 'stock_asc'
  | 'stock_desc'

export type ProductsListFilters = {
  search: string
  categoryFilter: string
  statusFilter: StatusFilter
  stockFilter: StockFilter
  sort: SortKey
  filtersOpen: boolean
}

export const DEFAULT_PRODUCTS_LIST_FILTERS: ProductsListFilters = {
  search: '',
  categoryFilter: 'all',
  statusFilter: 'all',
  stockFilter: 'all',
  sort: 'date_desc',
  filtersOpen: true,
}

const SORT_KEYS = new Set<SortKey>([
  'date_desc',
  'date_asc',
  'name_asc',
  'name_desc',
  'price_desc',
  'price_asc',
  'stock_asc',
  'stock_desc',
])

const STATUS_FILTERS = new Set<StatusFilter>(['all', 'published', 'draft'])
const STOCK_FILTERS = new Set<StockFilter>(['all', 'in_stock', 'low', 'out'])

function parseSort(value: string | null): SortKey {
  if (value && SORT_KEYS.has(value as SortKey)) return value as SortKey
  return DEFAULT_PRODUCTS_LIST_FILTERS.sort
}

function parseStatusFilter(value: string | null): StatusFilter {
  if (value && STATUS_FILTERS.has(value as StatusFilter)) return value as StatusFilter
  return DEFAULT_PRODUCTS_LIST_FILTERS.statusFilter
}

function parseStockFilter(value: string | null): StockFilter {
  if (value && STOCK_FILTERS.has(value as StockFilter)) return value as StockFilter
  return DEFAULT_PRODUCTS_LIST_FILTERS.stockFilter
}

export function parseProductsListQuery(
  searchParams: URLSearchParams | ReadonlyURLSearchParamsLike
): ProductsListFilters {
  const filtersOpenParam = searchParams.get('filters')
  return {
    search: searchParams.get('q') ?? DEFAULT_PRODUCTS_LIST_FILTERS.search,
    categoryFilter: searchParams.get('category') ?? DEFAULT_PRODUCTS_LIST_FILTERS.categoryFilter,
    statusFilter: parseStatusFilter(searchParams.get('status')),
    stockFilter: parseStockFilter(searchParams.get('stock')),
    sort: parseSort(searchParams.get('sort')),
    filtersOpen: filtersOpenParam == null ? true : filtersOpenParam !== '0',
  }
}

type ReadonlyURLSearchParamsLike = {
  get(name: string): string | null
}

export function serializeProductsListQuery(
  filters: ProductsListFilters,
  extras?: { scrollTo?: string }
): string {
  const params = new URLSearchParams()

  const q = filters.search.trim()
  if (q) params.set('q', q)
  if (filters.categoryFilter !== 'all') params.set('category', filters.categoryFilter)
  if (filters.statusFilter !== 'all') params.set('status', filters.statusFilter)
  if (filters.stockFilter !== 'all') params.set('stock', filters.stockFilter)
  if (filters.sort !== DEFAULT_PRODUCTS_LIST_FILTERS.sort) params.set('sort', filters.sort)
  if (!filters.filtersOpen) params.set('filters', '0')
  if (extras?.scrollTo) params.set('scrollTo', extras.scrollTo)

  return params.toString()
}

export function productsListHref(filters: ProductsListFilters, extras?: { scrollTo?: string }): string {
  const query = serializeProductsListQuery(filters, extras)
  return query ? `/admin/products?${query}` : '/admin/products'
}

export function productsEditHref(productId: string, filters: ProductsListFilters): string {
  const returnQuery = serializeProductsListQuery(filters)
  const params = new URLSearchParams()
  if (returnQuery) params.set('return', returnQuery)
  const suffix = params.toString()
  return suffix ? `/admin/products/${productId}/edit?${suffix}` : `/admin/products/${productId}/edit`
}

export function productsListHrefFromReturnQuery(
  returnQuery: string | null | undefined,
  extras?: { scrollTo?: string }
): string {
  const params = new URLSearchParams(returnQuery ?? '')
  if (extras?.scrollTo) params.set('scrollTo', extras.scrollTo)
  const query = params.toString()
  return query ? `/admin/products?${query}` : '/admin/products'
}
