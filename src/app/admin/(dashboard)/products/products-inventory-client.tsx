'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Filter, Search, ArrowUpDown, Eye, Pencil, Package, Trash2 } from 'lucide-react'
import {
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

function formatMoney(cents: number | null): string {
  if (cents == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso
  }
}

function stockState(row: AdminProductRow): 'out' | 'low' | 'ok' {
  if (row.quantity <= 0) return 'out'
  if (row.quantity <= row.lowStockThreshold) return 'low'
  return 'ok'
}

function stockBarPercent(row: AdminProductRow): number {
  if (row.quantity <= 0) return 0
  const cap = Math.max(row.quantity, row.lowStockThreshold * 2, 10)
  return Math.min(100, Math.round((row.quantity / cap) * 100))
}

interface ProductsInventoryClientProps {
  products: AdminProductRow[]
  categoryOptions: { slug: string; name: string }[]
  stats: {
    total: number
    published: number
    draft: number
    inStock: number
    outOfStock: number
    lowStock: number
  }
}

export default function ProductsInventoryClient({
  products,
  categoryOptions,
  stats,
}: ProductsInventoryClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filters = useMemo(() => parseProductsListQuery(searchParams), [searchParams])
  const [searchDraft, setSearchDraft] = useState(filters.search)
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set())
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')
  /** Last search value we wrote to the URL (or adopted from an external URL change). */
  const committedSearchRef = useRef(filters.search)
  const searchParamsRef = useRef(searchParams)
  searchParamsRef.current = searchParams

  // Drop stale removed ids after a server refresh brings a new product list.
  useEffect(() => {
    setRemovedIds((prev) => {
      if (prev.size === 0) return prev
      const next = new Set<string>()
      for (const id of prev) {
        if (products.some((p) => p.id === id)) next.add(id)
      }
      return next.size === prev.size ? prev : next
    })
  }, [products])

  // Adopt URL search only when it changed outside this input (back/forward, clear, share link).
  useEffect(() => {
    if (filters.search === committedSearchRef.current) return
    committedSearchRef.current = filters.search
    setSearchDraft(filters.search)
  }, [filters.search])

  const replaceFilters = useCallback(
    (next: ProductsListFilters) => {
      const query = serializeProductsListQuery(next)
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [pathname, router]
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

  const handleDeleteProduct = useCallback(
    async (product: AdminProductRow) => {
      const confirmed = window.confirm(
        `Delete “${product.title}”? This permanently removes the product and cannot be undone.`
      )
      if (!confirmed) return

      setDeleteError('')
      setDeletingId(product.id)
      try {
        const response = await fetch(`/api/admin/products/${product.id}`, {
          method: 'DELETE',
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(
            typeof data.error === 'string' ? data.error : 'Failed to delete product'
          )
        }
        setRemovedIds((prev) => new Set(prev).add(product.id))
        router.refresh()
      } catch (error) {
        setDeleteError(error instanceof Error ? error.message : 'Failed to delete product')
      } finally {
        setDeletingId(null)
      }
    },
    [router]
  )

  const filteredSorted = useMemo(() => {
    let list = products.filter((p) => !removedIds.has(p.id))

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
      list = list.filter((p) => {
        const s = stockState(p)
        if (filters.stockFilter === 'out') return s === 'out'
        if (filters.stockFilter === 'low') return s === 'low'
        if (filters.stockFilter === 'in_stock') return s === 'ok'
        return true
      })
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

    list.sort(cmp)
    return list
  }, [products, filters, searchDraft, removedIds])

  const grouped = useMemo(() => {
    const map = new Map<string, AdminProductRow[]>()
    for (const p of filteredSorted) {
      const key = p.groupKey
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(p)
    }
    const keys = Array.from(map.keys()).sort((a, b) => {
      if (a === 'Uncategorized') return 1
      if (b === 'Uncategorized') return -1
      return a.localeCompare(b)
    })
    return keys.map((k) => ({ groupKey: k, label: map.get(k)![0].categoryLabel, items: map.get(k)! }))
  }, [filteredSorted])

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

  if (products.length === 0) {
    return (
      <div className="admin-products-empty admin-products-v2-empty">
        <Package className="admin-products-empty-icon" strokeWidth={1.5} />
        <h3 className="admin-products-empty-title">No products</h3>
        <p className="admin-products-empty-description">Get started by creating a new product or importing from CSV.</p>
        <div className="admin-products-empty-actions">
          <Link href="/admin/products/new" className="admin-button primary">
            Add Product
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-products-v2">
      <section className="admin-products-v2-stats" aria-label="Product summary">
        <div className="admin-products-v2-stat-card">
          <p className="admin-products-v2-stat-label">Total products</p>
          <p className="admin-products-v2-stat-value">{stats.total.toLocaleString()}</p>
        </div>
        <div className="admin-products-v2-stat-card">
          <p className="admin-products-v2-stat-label">Published</p>
          <p className="admin-products-v2-stat-value admin-products-v2-stat-value--accent">{stats.published.toLocaleString()}</p>
        </div>
        <div className="admin-products-v2-stat-card">
          <p className="admin-products-v2-stat-label">In stock</p>
          <p className="admin-products-v2-stat-value">{stats.inStock.toLocaleString()}</p>
        </div>
        <div className="admin-products-v2-stat-card">
          <p className="admin-products-v2-stat-label">Out of stock</p>
          <p className="admin-products-v2-stat-value admin-products-v2-stat-value--danger">{stats.outOfStock.toLocaleString()}</p>
        </div>
      </section>

      <div className="admin-products-v2-toolbar">
        <div className="admin-products-v2-toolbar-row">
          <div className="admin-products-v2-search">
            <Search className="admin-products-v2-search-icon" aria-hidden />
            <input
              type="search"
              className="admin-products-v2-search-input"
              placeholder="Search title, SKU, or slug…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <button
            type="button"
            className="admin-products-v2-filter-toggle"
            onClick={() => patchFilters({ filtersOpen: !filters.filtersOpen })}
            aria-expanded={filters.filtersOpen}
          >
            <Filter className="admin-products-v2-icon-sm" aria-hidden />
            Filters
          </button>
        </div>

        {filters.filtersOpen && (
          <div className="admin-products-v2-filters">
            <label className="admin-products-v2-filter-field">
              <span>Category</span>
              <select
                className="admin-products-v2-select"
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
            </label>
            <label className="admin-products-v2-filter-field">
              <span>Status</span>
              <select
                className="admin-products-v2-select"
                value={filters.statusFilter}
                onChange={(e) => patchFilters({ statusFilter: e.target.value as StatusFilter })}
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>
            <label className="admin-products-v2-filter-field">
              <span>Stock</span>
              <select
                className="admin-products-v2-select"
                value={filters.stockFilter}
                onChange={(e) => patchFilters({ stockFilter: e.target.value as StockFilter })}
              >
                <option value="all">All stock levels</option>
                <option value="in_stock">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>
            </label>
            <label className="admin-products-v2-filter-field">
              <span>Sort</span>
              <select
                className="admin-products-v2-select"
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
            </label>
          </div>
        )}

        <p className="admin-products-v2-results-meta">
          <ArrowUpDown className="admin-products-v2-icon-sm" aria-hidden />
          Showing <strong>{filteredSorted.length}</strong> of {products.length} products
        </p>
      </div>

      {deleteError ? (
        <p className="admin-products-v2-delete-error" role="alert">
          {deleteError}
        </p>
      ) : null}

      {filteredSorted.length === 0 ? (
        <p className="admin-products-v2-no-match" role="status">
          No products match your filters. Try clearing search or setting filters to &quot;All&quot;.
        </p>
      ) : (
      <div className="admin-products-v2-table-wrap">
        <table className="admin-products-v2-table">
          <thead>
            <tr>
              <th className="admin-products-v2-th-product">Product</th>
              <th>SKU</th>
              <th>Added</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Price</th>
              <th className="admin-products-v2-th-actions">Actions</th>
            </tr>
          </thead>
          {grouped.map(({ groupKey, label, items }) => (
            <tbody key={groupKey} className="admin-products-v2-tbody-group">
              <tr className="admin-products-v2-category-row">
                <td colSpan={7}>
                  <span className="admin-products-v2-category-pill">{label}</span>
                  <span className="admin-products-v2-category-count">{items.length} item{items.length === 1 ? '' : 's'}</span>
                </td>
              </tr>
              {items.map((product) => {
                const st = stockState(product)
                const barPct = stockBarPercent(product)
                return (
                  <tr key={product.id} className="admin-products-v2-row" data-product-id={product.id}>
                    <td data-label="Product">
                      <div className="admin-products-v2-product-cell">
                        <div className="admin-products-v2-thumb">
                          {product.imageUrl ? (
                            <Image
                              src={product.imageUrl}
                              alt={product.imageAlt || product.title}
                              width={48}
                              height={48}
                              className="admin-products-v2-thumb-img"
                            />
                          ) : (
                            <div className="admin-products-v2-thumb-placeholder" aria-hidden>
                              <Package strokeWidth={1.25} />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="admin-products-v2-product-title">{product.title}</div>
                          <div className="admin-products-v2-product-sub">{product.categoryLabel}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="SKU">
                      <code className="admin-products-v2-mono">{product.sku || '—'}</code>
                    </td>
                    <td className="admin-products-v2-nowrap" data-label="Added">
                      {formatDate(product.created_at)}
                    </td>
                    <td data-label="Stock">
                      <div className="admin-products-v2-stock">
                        {st === 'out' && (
                          <span className="admin-products-v2-badge admin-products-v2-badge--out">Out of stock</span>
                        )}
                        {st === 'low' && (
                          <span className="admin-products-v2-badge admin-products-v2-badge--low">Low stock</span>
                        )}
                        {st === 'ok' && <span className="admin-products-v2-badge admin-products-v2-badge--ok">In stock</span>}
                        <div className="admin-products-v2-stock-bar-wrap" aria-hidden>
                          <div
                            className={`admin-products-v2-stock-bar admin-products-v2-stock-bar--${st}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <span className="admin-products-v2-stock-num">
                          {product.quantity} unit{product.quantity === 1 ? '' : 's'}
                          {st === 'low' ? ` (≤ ${product.lowStockThreshold} threshold)` : ''}
                        </span>
                      </div>
                    </td>
                    <td data-label="Status">
                      <span
                        className={`admin-products-v2-status-pill ${
                          product.status === 'published' ? 'admin-products-v2-status-pill--live' : ''
                        }`}
                      >
                        {product.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="admin-products-v2-price" data-label="Price">
                      {formatMoney(product.priceCents)}
                    </td>
                    <td data-label="Actions">
                      <div className="admin-products-v2-actions">
                        <Link
                          href={product.viewHref}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-products-v2-icon-btn"
                          title="View on storefront"
                        >
                          <Eye size={18} />
                        </Link>
                        <Link href={productsEditHref(product.id, filters)} className="admin-products-v2-icon-btn" title="Edit">
                          <Pencil size={18} />
                        </Link>
                        <button
                          type="button"
                          className="admin-products-v2-icon-btn admin-products-v2-icon-btn--danger"
                          title="Delete product"
                          aria-label={`Delete ${product.title}`}
                          disabled={deletingId === product.id}
                          onClick={() => void handleDeleteProduct(product)}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          ))}
        </table>
      </div>
      )}
    </div>
  )
}
