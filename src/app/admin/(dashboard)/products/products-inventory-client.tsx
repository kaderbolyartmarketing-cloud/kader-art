'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowUpDown,
  Box,
  ChevronDown,
  ChevronRight,
  Database,
  Eye,
  FileText,
  Filter,
  Image as ImageIcon,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import RowActionsMenu from '@/components/admin/dashboard/row-actions-menu'
import {
  DEFAULT_PRODUCTS_LIST_FILTERS,
  parseProductsListQuery,
  productsEditHref,
  serializeProductsListQuery,
  type ProductsListFilters,
  type SortKey,
  type StatusFilter,
  type StockFilter,
} from '@/lib/admin/products-list-query'

export type AdminProductRow = {
  id: string
  title: string
  slug: string
  status: 'draft' | 'published'
  created_at: string
  /** Primary category for grouping / display */
  groupKey: string
  categoryLabel: string
  categorySlug?: string
  sku: string
  priceCents: number | null
  quantity: number
  lowStockThreshold: number
  imageUrl: string | null
  imageAlt: string | null
  viewHref: string
}

type ProductStatus = AdminProductRow['status']
type Notice = { tone: 'ok' | 'error'; text: string } | null

const STOCK_LABELS = { out: 'Out of stock', low: 'Low stock', ok: 'In stock' } as const

function formatMoney(cents: number | null): string {
  if (cents == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
}

function formatCount(n: number): string {
  return n.toLocaleString('en-US')
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso
  }
}

function stockState(row: AdminProductRow): keyof typeof STOCK_LABELS {
  if (row.quantity <= 0) return 'out'
  if (row.quantity <= row.lowStockThreshold) return 'low'
  return 'ok'
}

function stockBarPercent(row: AdminProductRow): number {
  if (row.quantity <= 0) return 0
  const cap = Math.max(row.quantity, row.lowStockThreshold * 2, 10)
  return Math.min(100, Math.round((row.quantity / cap) * 100))
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`
}

async function readError(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => ({}))
  return typeof data.error === 'string' ? data.error : fallback
}

interface ProductsInventoryClientProps {
  products: AdminProductRow[]
  categoryOptions: { slug: string; name: string }[]
}

type StatCard = {
  label: string
  meta: string
  value: number
  icon: ComponentType<{ className?: string }>
  tone: 'green' | 'blue' | 'amber'
  /** Filter patch applied when the card is pressed; omitted cards are static. */
  filter?: Partial<ProductsListFilters>
  isActive?: boolean
}

export default function ProductsInventoryClient({ products, categoryOptions }: ProductsInventoryClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filters = useMemo(() => parseProductsListQuery(searchParams), [searchParams])
  const [searchDraft, setSearchDraft] = useState(filters.search)
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set())
  const [statusOverrides, setStatusOverrides] = useState<Record<string, ProductStatus>>({})
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set())
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const selectAllRef = useRef<HTMLInputElement>(null)
  /** Last search value we wrote to the URL (or adopted from an external URL change). */
  const committedSearchRef = useRef(filters.search)
  const searchParamsRef = useRef(searchParams)
  searchParamsRef.current = searchParams

  // A server refresh is the source of truth again: drop optimistic removals and status edits.
  useEffect(() => {
    setRemovedIds(new Set())
    setStatusOverrides({})
  }, [products])

  // Adopt URL search only when it changed outside this input (back/forward, clear, share link).
  useEffect(() => {
    if (filters.search === committedSearchRef.current) return
    committedSearchRef.current = filters.search
    setSearchDraft(filters.search)
  }, [filters.search])

  // Filtering is client-side (every product is already loaded), so sync the URL
  // with native replaceState. Next.js feeds this straight into useSearchParams
  // with no server round-trip. router.replace would refetch the dynamic page
  // first, leaving controlled selects on the old value until it returned — on
  // iOS, whose picker fires `change` per wheel tick, they visibly snapped back.
  const replaceFilters = useCallback(
    (next: ProductsListFilters) => {
      const query = serializeProductsListQuery(next)
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname)
    },
    [pathname]
  )

  const patchFilters = useCallback(
    (patch: Partial<ProductsListFilters>) => {
      const current = parseProductsListQuery(searchParamsRef.current)
      replaceFilters({ ...current, ...patch })
    },
    [replaceFilters]
  )

  // Debounce URL updates only — keep the input as the source of truth while typing.
  useEffect(() => {
    if (searchDraft === committedSearchRef.current) return

    const handle = window.setTimeout(() => {
      committedSearchRef.current = searchDraft
      patchFilters({ search: searchDraft })
    }, 300)

    return () => window.clearTimeout(handle)
  }, [searchDraft, patchFilters])

  const liveRows = useMemo(
    () =>
      products
        .filter((p) => !removedIds.has(p.id))
        .map((p) => (statusOverrides[p.id] ? { ...p, status: statusOverrides[p.id] } : p)),
    [products, removedIds, statusOverrides]
  )

  const stats = useMemo(() => {
    const counts = { total: liveRows.length, published: 0, ok: 0, low: 0, out: 0 }
    for (const row of liveRows) {
      if (row.status === 'published') counts.published++
      counts[stockState(row)]++
    }
    return counts
  }, [liveRows])

  const filteredSorted = useMemo(() => {
    let list = liveRows

    const q = searchDraft.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      )
    }

    if (filters.categoryFilter !== 'all') {
      list = list.filter((p) => p.groupKey === filters.categoryFilter)
    }

    if (filters.statusFilter !== 'all') {
      list = list.filter((p) => p.status === filters.statusFilter)
    }

    if (filters.stockFilter !== 'all') {
      const wanted = { in_stock: 'ok', low: 'low', out: 'out' }[filters.stockFilter]
      list = list.filter((p) => stockState(p) === wanted)
    }

    const cmp = (a: AdminProductRow, b: AdminProductRow) => {
      switch (filters.sort) {
        case 'name_asc':
          return a.title.localeCompare(b.title)
        case 'name_desc':
          return b.title.localeCompare(a.title)
        case 'price_asc':
          return (a.priceCents ?? 0) - (b.priceCents ?? 0)
        case 'price_desc':
          return (b.priceCents ?? 0) - (a.priceCents ?? 0)
        case 'stock_asc':
          return a.quantity - b.quantity
        case 'stock_desc':
          return b.quantity - a.quantity
        case 'date_asc':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        case 'date_desc':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }
    }

    return [...list].sort(cmp)
  }, [liveRows, filters, searchDraft])

  const grouped = useMemo(() => {
    const map = new Map<string, AdminProductRow[]>()
    for (const p of filteredSorted) {
      if (!map.has(p.groupKey)) map.set(p.groupKey, [])
      map.get(p.groupKey)!.push(p)
    }
    const keys = Array.from(map.keys()).sort((a, b) => {
      if (a === 'uncategorized') return 1
      if (b === 'uncategorized') return -1
      return a.localeCompare(b)
    })
    return keys.map((k) => ({ groupKey: k, label: map.get(k)![0].categoryLabel.split(' › ')[0], items: map.get(k)! }))
  }, [filteredSorted])

  // Selection only ever covers rows the user can currently see.
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev
      const visible = new Set(filteredSorted.map((p) => p.id))
      const next = new Set([...prev].filter((id) => visible.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [filteredSorted])

  const allSelected = filteredSorted.length > 0 && selectedIds.size === filteredSorted.length
  const someSelected = selectedIds.size > 0 && !allSelected

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected
  }, [someSelected])

  useEffect(() => {
    const scrollTo = searchParams.get('scrollTo')
    if (!scrollTo) return

    const timer = window.setTimeout(() => {
      const row = document.querySelector(`[data-product-id="${CSS.escape(scrollTo)}"]`)
      if (row) {
        row.scrollIntoView({ block: 'center' })
      }
      replaceFilters(filters)
    }, 50)

    return () => window.clearTimeout(timer)
  }, [searchParams, filteredSorted, filters, replaceFilters])

  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleGroup = (groupKey: string) =>
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })

  const setStatus = useCallback(
    async (ids: string[], status: ProductStatus) => {
      if (ids.length === 0) return
      setBusy(true)
      setNotice(null)
      try {
        const response = await fetch('/api/admin/products/status', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids, status }),
        })
        if (!response.ok) throw new Error(await readError(response, 'Unable to update status.'))
        setStatusOverrides((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, status])) }))
        setSelectedIds(new Set())
        setNotice({
          tone: 'ok',
          text: `${plural(ids.length, 'product')} ${status === 'published' ? 'published' : 'moved to draft'}.`,
        })
        router.refresh()
      } catch (error) {
        setNotice({
          tone: 'error',
          text: `${error instanceof Error ? error.message : 'Unable to update status.'} Try again.`,
        })
      } finally {
        setBusy(false)
      }
    },
    [router]
  )

  const deleteProducts = useCallback(
    async (targets: AdminProductRow[]) => {
      if (targets.length === 0) return
      const message =
        targets.length === 1
          ? `Delete “${targets[0].title}”? This permanently removes the product and can’t be undone.`
          : `Delete ${plural(targets.length, 'product')}? This permanently removes them and can’t be undone.`
      if (!window.confirm(message)) return

      setBusy(true)
      setNotice(null)
      const deleted: string[] = []
      const failed: string[] = []
      for (const product of targets) {
        const response = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' }).catch(() => null)
        if (response?.ok) deleted.push(product.id)
        else failed.push(product.title)
      }

      setRemovedIds((prev) => new Set([...prev, ...deleted]))
      setSelectedIds((prev) => new Set([...prev].filter((id) => !deleted.includes(id))))
      setBusy(false)
      setNotice(
        failed.length > 0
          ? {
              tone: 'error',
              text: `Unable to delete ${failed.length === 1 ? `“${failed[0]}”` : plural(failed.length, 'product')}. Refresh and try again.`,
            }
          : { tone: 'ok', text: `${plural(deleted.length, 'product')} deleted.` }
      )
      if (deleted.length > 0) router.refresh()
    },
    [router]
  )

  const hasActiveFilters =
    searchDraft.trim() !== '' ||
    filters.categoryFilter !== 'all' ||
    filters.statusFilter !== 'all' ||
    filters.stockFilter !== 'all'

  const clearFilters = () => {
    committedSearchRef.current = ''
    setSearchDraft('')
    replaceFilters({ ...DEFAULT_PRODUCTS_LIST_FILTERS, sort: filters.sort, filtersOpen: filters.filtersOpen })
  }

  const statCards: StatCard[] = [
    { label: 'Total products', meta: 'All products in catalog', value: stats.total, icon: Box, tone: 'green' },
    {
      label: 'Published',
      meta: 'Live on storefront',
      value: stats.published,
      icon: FileText,
      tone: 'blue',
      filter: { statusFilter: filters.statusFilter === 'published' ? 'all' : 'published' },
      isActive: filters.statusFilter === 'published',
    },
    {
      label: 'In stock',
      meta: 'Available for purchase',
      value: stats.ok,
      icon: Database,
      tone: 'green',
      filter: { stockFilter: filters.stockFilter === 'in_stock' ? 'all' : 'in_stock' },
      isActive: filters.stockFilter === 'in_stock',
    },
    {
      label: 'Low stock',
      meta: 'At or below threshold',
      value: stats.low,
      icon: AlertTriangle,
      tone: 'amber',
      filter: { stockFilter: filters.stockFilter === 'low' ? 'all' : 'low' },
      isActive: filters.stockFilter === 'low',
    },
  ]

  if (products.length === 0) {
    return (
      <div className="admin-dash-card admin-dash-empty admin-prod-empty">
        <Box className="admin-dash-empty-icon" aria-hidden />
        <p className="admin-dash-empty-title">No products yet</p>
        <p className="admin-dash-empty-text">Add your first artwork or import your catalog from a CSV file.</p>
        <div className="admin-dash-actions admin-prod-empty-actions">
          <Link href="/admin/products/new" className="admin-dash-button is-primary">
            Add product
          </Link>
          <Link href="/admin/import" className="admin-dash-button">
            Import CSV
          </Link>
        </div>
      </div>
    )
  }

  const selectedRows = filteredSorted.filter((p) => selectedIds.has(p.id))

  return (
    <>
      <ul className="admin-dash-stats" aria-label="Product summary">
        {statCards.map((card) => {
          const Icon = card.icon
          const body = (
            <>
              <span className={`admin-dash-stat-icon is-${card.tone}`} aria-hidden>
                <Icon className="admin-dash-icon-20" />
              </span>
              <span className="admin-dash-stat-body">
                <span className="admin-dash-stat-label">{card.label}</span>
                <span className="admin-dash-stat-value">{formatCount(card.value)}</span>
                <span className="admin-dash-stat-meta">{card.meta}</span>
              </span>
            </>
          )
          return (
            <li key={card.label}>
              {card.filter ? (
                <button
                  type="button"
                  className={`admin-dash-card admin-dash-stat is-link admin-prod-stat${card.isActive ? ' is-active' : ''}`}
                  aria-pressed={card.isActive}
                  onClick={() => patchFilters(card.filter!)}
                >
                  {body}
                  <ChevronRight className="admin-dash-icon-18 admin-dash-stat-chevron" aria-hidden />
                </button>
              ) : (
                <div className="admin-dash-card admin-dash-stat">{body}</div>
              )}
            </li>
          )
        })}
      </ul>

      <section className="admin-dash-card admin-prod-toolbar" aria-label="Search and filter products">
        <div className="admin-prod-toolbar-row">
          <div className="admin-prod-search">
            <Search className="admin-prod-search-icon" aria-hidden />
            <input
              type="search"
              className="admin-prod-search-input"
              placeholder="Search title, SKU, or slug…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <button
            type="button"
            className="admin-dash-button"
            onClick={() => patchFilters({ filtersOpen: !filters.filtersOpen })}
            aria-expanded={filters.filtersOpen}
            aria-controls="admin-prod-filters"
          >
            <Filter className="admin-dash-icon-16" aria-hidden />
            Filters
          </button>
        </div>

        {filters.filtersOpen ? (
          <div id="admin-prod-filters" className="admin-prod-filters">
            <label className="admin-prod-filter">
              <span className="admin-prod-filter-label">Category</span>
              <span className="admin-dash-select-wrap">
                <select
                  className="admin-dash-select admin-prod-select"
                  value={filters.categoryFilter}
                  onChange={(e) => patchFilters({ categoryFilter: e.target.value })}
                >
                  <option value="all">All categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="admin-dash-select-icon" aria-hidden />
              </span>
            </label>
            <label className="admin-prod-filter">
              <span className="admin-prod-filter-label">Status</span>
              <span className="admin-dash-select-wrap">
                <select
                  className="admin-dash-select admin-prod-select"
                  value={filters.statusFilter}
                  onChange={(e) => patchFilters({ statusFilter: e.target.value as StatusFilter })}
                >
                  <option value="all">All statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
                <ChevronDown className="admin-dash-select-icon" aria-hidden />
              </span>
            </label>
            <label className="admin-prod-filter">
              <span className="admin-prod-filter-label">Stock</span>
              <span className="admin-dash-select-wrap">
                <select
                  className="admin-dash-select admin-prod-select"
                  value={filters.stockFilter}
                  onChange={(e) => patchFilters({ stockFilter: e.target.value as StockFilter })}
                >
                  <option value="all">All stock levels</option>
                  <option value="in_stock">In stock</option>
                  <option value="low">Low stock</option>
                  <option value="out">Out of stock</option>
                </select>
                <ChevronDown className="admin-dash-select-icon" aria-hidden />
              </span>
            </label>
            <label className="admin-prod-filter">
              <span className="admin-prod-filter-label">Sort</span>
              <span className="admin-dash-select-wrap">
                <select
                  className="admin-dash-select admin-prod-select"
                  value={filters.sort}
                  onChange={(e) => patchFilters({ sort: e.target.value as SortKey })}
                >
                  <option value="date_desc">Newest first</option>
                  <option value="date_asc">Oldest first</option>
                  <option value="name_asc">Name A–Z</option>
                  <option value="name_desc">Name Z–A</option>
                  <option value="price_desc">Price high–low</option>
                  <option value="price_asc">Price low–high</option>
                  <option value="stock_asc">Stock low–high</option>
                  <option value="stock_desc">Stock high–low</option>
                </select>
                <ChevronDown className="admin-dash-select-icon" aria-hidden />
              </span>
            </label>
          </div>
        ) : null}

        <div className="admin-prod-results">
          <p className="admin-prod-results-text" role="status">
            <ArrowUpDown className="admin-dash-icon-14" aria-hidden />
            Showing <strong>{formatCount(filteredSorted.length)}</strong> of {plural(liveRows.length, 'product')}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="admin-prod-clear" onClick={clearFilters}>
              <X className="admin-dash-icon-14" aria-hidden />
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {notice ? (
        <p
          className={notice.tone === 'error' ? 'admin-dash-error' : 'admin-prod-notice'}
          role={notice.tone === 'error' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      ) : null}

      {filteredSorted.length === 0 ? (
        <div className="admin-dash-card admin-dash-empty">
          <Search className="admin-dash-empty-icon" aria-hidden />
          <p className="admin-dash-empty-title">
            {searchDraft.trim() ? `No products match “${searchDraft.trim()}”` : 'No products match these filters'}
          </p>
          <p className="admin-dash-empty-text">Try another search or clear the filters to see every product.</p>
          <button type="button" className="admin-dash-button admin-prod-empty-button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <section className="admin-dash-card admin-prod-table-card" aria-label="Products">
          {selectedIds.size > 0 ? (
            <div className="admin-prod-bulkbar">
              <p className="admin-prod-bulkbar-count">{plural(selectedIds.size, 'product')} selected</p>
              <div className="admin-prod-bulkbar-actions">
                <button
                  type="button"
                  className="admin-dash-button is-compact"
                  disabled={busy}
                  onClick={() => void setStatus([...selectedIds], 'published')}
                >
                  Publish
                </button>
                <button
                  type="button"
                  className="admin-dash-button is-compact"
                  disabled={busy}
                  onClick={() => void setStatus([...selectedIds], 'draft')}
                >
                  Move to draft
                </button>
                <button
                  type="button"
                  className="admin-dash-button is-compact is-danger"
                  disabled={busy}
                  onClick={() => void deleteProducts(selectedRows)}
                >
                  <Trash2 className="admin-dash-icon-14" aria-hidden />
                  Delete
                </button>
                <button
                  type="button"
                  className="admin-prod-clear"
                  disabled={busy}
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear selection
                </button>
              </div>
            </div>
          ) : null}

          <table className="admin-prod-table">
            <thead>
              <tr>
                <th scope="col" className="admin-prod-check-cell">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    className="admin-prod-checkbox"
                    checked={allSelected}
                    onChange={() =>
                      setSelectedIds(allSelected ? new Set() : new Set(filteredSorted.map((p) => p.id)))
                    }
                    aria-label={allSelected ? 'Deselect all products' : `Select all ${filteredSorted.length} products`}
                  />
                </th>
                <th scope="col">Product</th>
                <th scope="col">SKU</th>
                <th scope="col">Added</th>
                <th scope="col">Stock</th>
                <th scope="col">Status</th>
                <th scope="col">Price</th>
                <th scope="col" className="admin-prod-actions-head">
                  Actions
                </th>
              </tr>
            </thead>
            {grouped.map(({ groupKey, label, items }) => {
              const collapsed = collapsedGroups.has(groupKey)
              return (
                <tbody key={groupKey} className="admin-prod-group">
                  <tr className="admin-prod-group-row">
                    <td colSpan={8}>
                      <button
                        type="button"
                        className="admin-prod-group-toggle"
                        aria-expanded={!collapsed}
                        onClick={() => toggleGroup(groupKey)}
                      >
                        <ChevronDown
                          className={`admin-dash-icon-16 admin-prod-group-chevron${collapsed ? ' is-collapsed' : ''}`}
                          aria-hidden
                        />
                        <span className="admin-prod-group-label">{label}</span>
                        <span className="admin-prod-group-count">{plural(items.length, 'item')}</span>
                      </button>
                    </td>
                  </tr>
                  {collapsed
                    ? null
                    : items.map((product) => {
                        const st = stockState(product)
                        const selected = selectedIds.has(product.id)
                        return (
                          <tr
                            key={product.id}
                            className={`admin-prod-row${selected ? ' is-selected' : ''}`}
                            data-product-id={product.id}
                          >
                            <td className="admin-prod-check-cell">
                              <input
                                type="checkbox"
                                className="admin-prod-checkbox"
                                checked={selected}
                                onChange={() => toggleSelected(product.id)}
                                aria-label={`Select ${product.title}`}
                              />
                            </td>
                            <td data-label="Product" className="admin-prod-product-cell">
                              <span className="admin-dash-product">
                                <span className="admin-dash-thumb admin-prod-thumb">
                                  {product.imageUrl ? (
                                    <Image
                                      src={product.imageUrl}
                                      alt=""
                                      width={44}
                                      height={44}
                                      className="admin-dash-thumb-img"
                                    />
                                  ) : (
                                    <ImageIcon className="admin-dash-icon-16" aria-hidden />
                                  )}
                                </span>
                                <span className="admin-prod-product-text">
                                  <Link
                                    href={productsEditHref(product.id, filters)}
                                    className="admin-dash-product-link admin-prod-title"
                                    title={product.title}
                                  >
                                    {product.title}
                                  </Link>
                                  <span className="admin-dash-subtext">{product.categoryLabel}</span>
                                </span>
                              </span>
                            </td>
                            <td data-label="SKU">
                              {product.sku ? <code className="admin-prod-sku">{product.sku}</code> : '—'}
                            </td>
                            <td data-label="Added" className="admin-prod-nowrap">
                              {formatDate(product.created_at)}
                            </td>
                            <td data-label="Stock">
                              <span className="admin-prod-stock">
                                <span className={`admin-prod-stock-pill is-${st}`}>{STOCK_LABELS[st]}</span>
                                <span className="admin-prod-stock-bar" aria-hidden>
                                  <span
                                    className={`admin-prod-stock-bar-fill is-${st}`}
                                    style={{ width: `${stockBarPercent(product)}%` }}
                                  />
                                </span>
                                <span className="admin-dash-subtext">
                                  {plural(product.quantity, 'unit')}
                                  {st === 'low' ? ` (≤ ${product.lowStockThreshold} threshold)` : ''}
                                </span>
                              </span>
                            </td>
                            <td data-label="Status">
                              <span className={`admin-prod-status is-${product.status}`}>
                                {product.status === 'published' ? 'Published' : 'Draft'}
                              </span>
                            </td>
                            <td data-label="Price" className="admin-prod-price">
                              {formatMoney(product.priceCents)}
                            </td>
                            <td className="admin-prod-actions-cell">
                              <span className="admin-prod-actions">
                                {product.status === 'published' ? (
                                  <a
                                    href={product.viewHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="admin-prod-icon-btn"
                                    aria-label={`View ${product.title} on storefront`}
                                    title="View on storefront"
                                  >
                                    <Eye className="admin-dash-icon-16" aria-hidden />
                                  </a>
                                ) : (
                                  <span className="admin-prod-icon-btn is-placeholder" aria-hidden />
                                )}
                                <Link
                                  href={productsEditHref(product.id, filters)}
                                  className="admin-prod-icon-btn"
                                  aria-label={`Edit ${product.title}`}
                                  title="Edit"
                                >
                                  <Pencil className="admin-dash-icon-16" aria-hidden />
                                </Link>
                                <button
                                  type="button"
                                  className="admin-prod-icon-btn is-danger"
                                  aria-label={`Delete ${product.title}`}
                                  title="Delete"
                                  disabled={busy}
                                  onClick={() => void deleteProducts([product])}
                                >
                                  <Trash2 className="admin-dash-icon-16" aria-hidden />
                                </button>
                                <RowActionsMenu
                                  label={`More actions for ${product.title}`}
                                  actions={[
                                    product.status === 'published'
                                      ? {
                                          label: 'Move to draft',
                                          onSelect: () => void setStatus([product.id], 'draft'),
                                          disabled: busy,
                                        }
                                      : {
                                          label: 'Publish',
                                          onSelect: () => void setStatus([product.id], 'published'),
                                          disabled: busy,
                                        },
                                    { label: 'Edit product', href: productsEditHref(product.id, filters) },
                                  ]}
                                />
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                </tbody>
              )
            })}
          </table>
        </section>
      )}
    </>
  )
}
