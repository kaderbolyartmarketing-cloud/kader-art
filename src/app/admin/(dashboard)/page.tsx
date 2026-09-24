import type { ComponentType } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  BarChart3,
  Box,
  ChevronRight,
  Image as ImageIcon,
  PackageOpen,
  Plus,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react'
import { createClient } from '../../../lib/supabase/server'
import { getAdminSession } from '@/lib/auth/admin-session'
import { hasAdminPageAccess, type AdminPageKey } from '@/lib/auth/admin-pages'
import { fulfillmentStatusLabel, normalizeFulfillmentStatus } from '@/lib/orders/fulfillment-status'
import { loadDashboardData, parseRangeDays, type StockState } from '@/lib/admin/dashboard-data'
import { DASHBOARD_TIME_ZONE } from '@/lib/admin/dashboard-shared'
import DashboardRangeMenu from '@/components/admin/dashboard/dashboard-range-menu'
import DashboardChartCard from '@/components/admin/dashboard/dashboard-chart-card'
import RowActionsMenu from '@/components/admin/dashboard/row-actions-menu'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

const STOCK_LABELS: Record<StockState, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
}

const orderDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: DASHBOARD_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const orderTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: DASHBOARD_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})

function formatMoney(amount: number, currency = 'USD', fractionDigits = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)
}

function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US', { notation: n >= 10000 ? 'compact' : 'standard' }).format(n)
}

function initials(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function firstName(displayName: string | null | undefined, email: string | undefined): string {
  const fromName = displayName?.trim().split(/\s+/)[0]
  if (fromName) return fromName
  const fromEmail = email?.split('@')[0]?.replace(/[^a-zA-Z]/g, '')
  return fromEmail ? fromEmail.charAt(0).toUpperCase() + fromEmail.slice(1) : 'there'
}

type StatCard = {
  label: string
  value: string
  meta: string
  href: string
  pageKey: AdminPageKey
  icon: ComponentType<{ className?: string }>
  tone: 'green' | 'amber' | 'blue'
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>
}) {
  const { range } = await searchParams
  const supabase = await createClient()
  const [session, data] = await Promise.all([getAdminSession(), loadDashboardData(supabase, parseRangeDays(range))])

  const pageKeys = session?.pageKeys ?? []
  const canAccess = (key: AdminPageKey) => hasAdminPageAccess(pageKeys, key)
  const rangeSuffix = `(${data.rangeDays} days)`

  const statCards: StatCard[] = data.stats
    ? [
        {
          label: 'Products',
          value: formatCount(data.stats.totalProducts),
          meta: `${formatCount(data.stats.publishedProducts)} published`,
          href: '/admin/products',
          pageKey: 'products',
          icon: Box,
          tone: 'green',
        },
        {
          label: `Orders ${rangeSuffix}`,
          value: formatCount(data.stats.orders),
          meta: `${formatMoney(data.stats.revenue)} revenue`,
          href: '/admin/orders',
          pageKey: 'orders',
          icon: ShoppingBag,
          tone: 'amber',
        },
        {
          label: `Product views ${rangeSuffix}`,
          value: formatCount(data.stats.productViews),
          meta: 'Artwork page visits',
          href: '/admin/analytics/traffic',
          pageKey: 'analytics',
          icon: BarChart3,
          tone: 'blue',
        },
        {
          label: `Add to cart ${rangeSuffix}`,
          value: formatCount(data.stats.addToCarts),
          meta: `${
            data.stats.productViews > 0
              ? ((data.stats.addToCarts / data.stats.productViews) * 100).toFixed(1)
              : '0.0'
          }% of product views`,
          href: '/admin/analytics/sales',
          pageKey: 'analytics',
          icon: ShoppingCart,
          tone: 'green',
        },
      ]
    : []

  return (
    <div className="admin-dash">
      <header className="admin-dash-header">
        <div className="admin-dash-heading">
          <p className="admin-dash-eyebrow">Dashboard</p>
          <h1 className="admin-dash-title">
            Welcome back, {firstName(session?.user.display_name, session?.user.email)}{' '}
            <span aria-hidden>👋</span>
          </h1>
          <p className="admin-dash-subtitle">Manage your art inventory, track sales, and grow your business.</p>
        </div>
        <div className="admin-dash-actions">
          <DashboardRangeMenu rangeDays={data.rangeDays} rangeLabel={data.rangeLabel} />
          <Link href="/admin/products/new" className="admin-dash-button is-primary">
            <Plus className="admin-dash-icon-16" aria-hidden />
            Add product
          </Link>
          <Link href="/admin/import" className="admin-dash-button">
            Import CSV
          </Link>
        </div>
      </header>

      <section aria-labelledby="admin-dash-summary-heading">
        <h2 id="admin-dash-summary-heading" className="sr-only">
          Summary for the last {data.rangeDays} days
        </h2>
        {data.stats ? (
          <ul className="admin-dash-stats">
            {statCards.map((card) => {
              const Icon = card.icon
              const body = (
                <>
                  <span className={`admin-dash-stat-icon is-${card.tone}`} aria-hidden>
                    <Icon className="admin-dash-icon-20" />
                  </span>
                  <span className="admin-dash-stat-body">
                    <span className="admin-dash-stat-label">{card.label}</span>
                    <span className="admin-dash-stat-value">{card.value}</span>
                    <span className="admin-dash-stat-meta">{card.meta}</span>
                  </span>
                </>
              )
              return (
                <li key={card.label}>
                  {canAccess(card.pageKey) ? (
                    <Link href={card.href} className="admin-dash-card admin-dash-stat is-link">
                      {body}
                      <ChevronRight className="admin-dash-icon-18 admin-dash-stat-chevron" aria-hidden />
                    </Link>
                  ) : (
                    <div className="admin-dash-card admin-dash-stat">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="admin-dash-error" role="alert">
            Unable to load summary figures. Refresh the page to try again.
          </p>
        )}
      </section>

      <div className="admin-dash-row admin-dash-row--insights">
        <DashboardChartCard series={data.series} dayLabels={data.dayLabels} rangeDays={data.rangeDays} />

        <section className="admin-dash-card" aria-labelledby="admin-dash-categories-heading">
          <div className="admin-dash-card-head">
            <h2 id="admin-dash-categories-heading" className="admin-dash-card-title">
              Top categories
            </h2>
            {canAccess('analytics') ? (
              <Link href="/admin/analytics/traffic" className="admin-dash-link">
                View all
                <span className="sr-only"> traffic analytics</span>
              </Link>
            ) : null}
          </div>
          {data.topCategories === null ? (
            <p className="admin-dash-error" role="alert">
              Unable to load category views. Refresh the page to try again.
            </p>
          ) : data.topCategories.length === 0 ? (
            <div className="admin-dash-empty">
              <p className="admin-dash-empty-title">No category views yet</p>
              <p className="admin-dash-empty-text">
                Categories rank here once visitors open artwork pages.
              </p>
            </div>
          ) : (
            <ul className="admin-dash-categories">
              {data.topCategories.map((cat) => (
                <li key={cat.name} className="admin-dash-category">
                  <span className="admin-dash-thumb is-sm">
                    {cat.imageUrl ? (
                      <Image src={cat.imageUrl} alt="" width={36} height={36} className="admin-dash-thumb-img" />
                    ) : (
                      <ImageIcon className="admin-dash-icon-16" aria-hidden />
                    )}
                  </span>
                  <span className="admin-dash-category-name">{cat.name}</span>
                  <span className="admin-dash-category-stats">
                    <span className="admin-dash-category-numbers">
                      <span>{formatCount(cat.views)} views</span>
                      <span className="admin-dash-category-share">{cat.share}%</span>
                    </span>
                    <span className="admin-dash-bar" aria-hidden>
                      <span className="admin-dash-bar-fill" style={{ width: `${cat.share}%` }} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="admin-dash-row">
        <section className="admin-dash-card is-flush" aria-labelledby="admin-dash-products-heading">
          <div className="admin-dash-card-head">
            <h2 id="admin-dash-products-heading" className="admin-dash-card-title">
              Recent products
            </h2>
            <Link href="/admin/products" className="admin-dash-link">
              View all products
              <ArrowRight className="admin-dash-icon-14" aria-hidden />
            </Link>
          </div>

          {data.recentProducts === null ? (
            <p className="admin-dash-error" role="alert">
              Unable to load products. Refresh the page to try again.
            </p>
          ) : data.recentProducts.length === 0 ? (
            <div className="admin-dash-empty">
              <p className="admin-dash-empty-title">No products yet</p>
              <p className="admin-dash-empty-text">New artworks appear here with their stock and price.</p>
              <Link href="/admin/products/new" className="admin-dash-link">
                Add a product
              </Link>
            </div>
          ) : (
            <table className="admin-dash-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.recentProducts.map((product) => (
                  <tr key={product.id}>
                    <td data-label="Product">
                      <span className="admin-dash-product">
                        <span className="admin-dash-thumb">
                          {product.imageUrl ? (
                            <Image
                              src={product.imageUrl}
                              alt=""
                              width={40}
                              height={40}
                              className="admin-dash-thumb-img"
                            />
                          ) : (
                            <ImageIcon className="admin-dash-icon-16" aria-hidden />
                          )}
                        </span>
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="admin-dash-product-link"
                          title={product.title}
                        >
                          {product.title}
                        </Link>
                      </span>
                    </td>
                    <td data-label="Stock">
                      <span className={`admin-dash-pill is-${product.stock}`}>{STOCK_LABELS[product.stock]}</span>
                      <span className="admin-dash-subtext">
                        {product.quantity} {product.quantity === 1 ? 'unit' : 'units'}
                      </span>
                    </td>
                    <td data-label="Price" className="admin-dash-num">
                      {product.priceCents !== null ? formatMoney(product.priceCents / 100, product.currency) : '—'}
                    </td>
                    <td data-label="Status">
                      <span className={`admin-dash-status is-${product.status}`}>
                        {product.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="admin-dash-actions-cell">
                      <RowActionsMenu
                        label={`Actions for ${product.title}`}
                        actions={[
                          { label: 'Edit product', href: `/admin/products/${product.id}/edit` },
                          ...(product.status === 'published'
                            ? [{ label: 'View on storefront', href: product.storefrontHref, external: true }]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="admin-dash-card is-flush" aria-labelledby="admin-dash-orders-heading">
          <div className="admin-dash-card-head">
            <h2 id="admin-dash-orders-heading" className="admin-dash-card-title">
              Recent orders
            </h2>
            {canAccess('orders') ? (
              <Link href="/admin/orders" className="admin-dash-link">
                View all orders
                <ArrowRight className="admin-dash-icon-14" aria-hidden />
              </Link>
            ) : null}
          </div>

          {data.recentOrders === null ? (
            <p className="admin-dash-error" role="alert">
              Unable to load orders. Refresh the page to try again.
            </p>
          ) : (
            <>
              {data.recentOrders.length > 0 ? (
                <table className="admin-dash-table">
                  <thead>
                    <tr>
                      <th scope="col">Customer</th>
                      <th scope="col">Date</th>
                      <th scope="col">Status</th>
                      <th scope="col">Total</th>
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((order) => {
                      const placed = new Date(order.placedAt)
                      const status = normalizeFulfillmentStatus(order.fulfillmentStatus)
                      return (
                        <tr key={order.id}>
                          <td data-label="Customer">
                            <span className="admin-dash-customer">
                              <span className="admin-dash-avatar" aria-hidden>
                                {initials(order.customer)}
                              </span>
                              <span className="admin-dash-customer-text">
                                <span className="admin-dash-primary-text">{order.customer}</span>
                                {order.reference ? (
                                  <span className="admin-dash-subtext">#{order.reference}</span>
                                ) : null}
                              </span>
                            </span>
                          </td>
                          <td data-label="Date">
                            <span className="admin-dash-primary-text is-regular">{orderDateFormat.format(placed)}</span>
                            <span className="admin-dash-subtext">{orderTimeFormat.format(placed)}</span>
                          </td>
                          <td data-label="Status">
                            <span className={`admin-dash-pill is-${status}`}>
                              {fulfillmentStatusLabel(status)}
                            </span>
                          </td>
                          <td data-label="Total" className="admin-dash-num">
                            {formatMoney(order.total, order.currency, 2)}
                          </td>
                          <td className="admin-dash-actions-cell">
                            {canAccess('orders') ? (
                              <RowActionsMenu
                                orientation="vertical"
                                label={`Actions for order from ${order.customer}`}
                                actions={[{ label: 'Open in orders', href: '/admin/orders' }]}
                              />
                            ) : null}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : null}

              {data.recentOrders.length < 5 ? (
                <div className="admin-dash-empty">
                  <PackageOpen className="admin-dash-empty-icon" aria-hidden />
                  <p className="admin-dash-empty-title">
                    {data.recentOrders.length === 0 ? 'No orders yet' : 'No more recent orders'}
                  </p>
                  <p className="admin-dash-empty-text">New orders will appear here.</p>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
