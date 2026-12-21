'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpDown,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Copy,
  MapPin,
  Mail,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import RowActionsMenu from '@/components/admin/dashboard/row-actions-menu'
import {
  allowedFulfillmentStatuses,
  fulfillmentStatusLabel,
  normalizeFulfillmentStatus,
  orderHasPrintItems,
  type FulfillmentStatus,
} from '@/lib/orders/fulfillment-status'
import { deliveryAsText, readOrderDelivery } from '@/lib/orders/delivery'

export type AdminOrderRow = {
  id: string
  square_order_id: string | null
  customer_name: string | null
  customer_email: string | null
  customer_phone: string | null
  /** Checkout delivery snapshot (address, phone). Parsed by `readOrderDelivery`. */
  delivery_details: unknown
  cart_items: unknown
  total_amount: number | string | null
  currency: string | null
  fulfillment_status: string | null
  status: string
  paid_at: string | null
  created_at: string
}

type CartItem = {
  name?: string
  quantity?: number
  assetUrl?: string
  image?: string
  isPrint?: boolean
  is_print?: boolean
}

type Notice = { type: 'ok' | 'warn'; text: string } | null

const PAGE_SIZE = 8

function amountValue(amount: number | string | null): number {
  const value = typeof amount === 'number' ? amount : Number.parseFloat(String(amount ?? 0))
  return Number.isFinite(value) ? value : 0
}

function formatMoney(amount: number | string | null, currency: string | null): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'USD').toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountValue(amount))
}

function orderNumber(order: AdminOrderRow): string {
  return order.square_order_id || order.id
}

function shortOrderNumber(order: AdminOrderRow): string {
  const value = orderNumber(order)
  return `#${value.replace(/^#/, '').slice(-8).toUpperCase()}`
}

function cartItems(value: unknown): CartItem[] {
  return Array.isArray(value) ? (value as CartItem[]) : []
}

function itemCount(value: unknown): number {
  return cartItems(value).reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0)
}

function primaryItem(value: unknown): { name: string; detail: string; image: string | null } {
  const items = cartItems(value)
  const first = items[0]
  if (!first) return { name: 'Order item', detail: 'No item details', image: null }
  const count = itemCount(value)
  return {
    name: first.name?.trim() || 'Order item',
    detail: count > 1 ? `${count} items` : '1 item',
    image: first.assetUrl || first.image || null,
  }
}

function formatDate(iso: string | null): { date: string; time: string } {
  const parsed = new Date(iso || '')
  if (Number.isNaN(parsed.getTime())) return { date: '—', time: '' }
  return {
    date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(parsed),
    time: new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(parsed),
  }
}

function initials(name: string | null): string {
  const parts = (name || 'Guest customer').trim().split(/\s+/)
  return parts.slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replaceAll('"', '""')}"`
}

export default function OrdersClient({ initialOrders }: { initialOrders: AdminOrderRow[] }) {
  const [orders, setOrders] = useState(initialOrders)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | FulfillmentStatus>('all')
  const [dateRange, setDateRange] = useState('all')
  const [fulfillment, setFulfillment] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const selectAllRef = useRef<HTMLInputElement>(null)

  const rows = useMemo(
    () =>
      orders.map((order) => ({
        ...order,
        hasPrint: orderHasPrintItems(order.cart_items),
        delivery: readOrderDelivery(order.delivery_details, {
          name: order.customer_name,
          phone: order.customer_phone,
        }),
        displayStatus: normalizeFulfillmentStatus(order.fulfillment_status),
      })),
    [orders]
  )

  const stats = useMemo(() => {
    const pending = rows.filter((row) => row.displayStatus === 'new_order' || row.displayStatus === 'print_processing').length
    const delivered = rows.filter((row) => row.displayStatus === 'delivered').length
    const revenue = rows.reduce((sum, row) => sum + amountValue(row.total_amount), 0)
    return { total: rows.length, pending, delivered, revenue }
  }, [rows])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const since = dateRange === 'all' ? null : Date.now() - Number(dateRange) * 86_400_000
    return rows
      .filter((row) => {
        const items = cartItems(row.cart_items)
        const haystack = [
          row.customer_name,
          row.customer_email,
          row.square_order_id,
          row.id,
          row.delivery?.addressLines.join(' '),
          row.delivery?.phone,
          ...items.map((item) => item.name),
        ].join(' ').toLowerCase()
        if (query && !haystack.includes(query)) return false
        if (status !== 'all' && row.displayStatus !== status) return false
        if (since && new Date(row.paid_at || row.created_at).getTime() < since) return false
        if (fulfillment === 'print' && !row.hasPrint) return false
        if (fulfillment === 'original' && row.hasPrint) return false
        return true
      })
      .sort((a, b) => {
        if (sort === 'oldest') return +new Date(a.created_at) - +new Date(b.created_at)
        if (sort === 'high') return amountValue(b.total_amount) - amountValue(a.total_amount)
        if (sort === 'low') return amountValue(a.total_amount) - amountValue(b.total_amount)
        return +new Date(b.created_at) - +new Date(a.created_at)
      })
  }, [dateRange, fulfillment, rows, search, sort, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visibleRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const selectedVisible = visibleRows.filter((row) => selectedIds.has(row.id)).length

  useEffect(() => setPage(1), [search, status, dateRange, fulfillment, sort])
  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectedVisible > 0 && selectedVisible < visibleRows.length
    }
  }, [selectedVisible, visibleRows.length])

  const updateStatus = async (orderId: string, next: FulfillmentStatus) => {
    setSavingId(orderId)
    setNotice(null)
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fulfillment_status: next }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setNotice({ type: 'warn', text: typeof data.error === 'string' ? data.error : 'Update failed.' })
        return
      }
      setOrders((current) =>
        current.map((order) => order.id === orderId ? { ...order, fulfillment_status: next } : order)
      )
      setNotice(data.emailSent
        ? { type: 'ok', text: 'Status updated and the customer was emailed.' }
        : { type: 'ok', text: 'Order status updated.' })
    } catch {
      setNotice({ type: 'warn', text: 'Network error while saving the order.' })
    } finally {
      setSavingId(null)
    }
  }

  const exportCsv = () => {
    const header = ['Order', 'Customer', 'Email', 'Ship to', 'Phone', 'Items', 'Total', 'Currency', 'Status', 'Paid at']
    const body = filtered.map((order) => [
      orderNumber(order),
      order.customer_name || '',
      order.customer_email || '',
      order.delivery ? [order.delivery.recipient, ...order.delivery.addressLines].filter(Boolean).join(', ') : '',
      order.delivery?.phone || '',
      cartItems(order.cart_items).map((item) => `${item.name || 'Item'} x${item.quantity || 1}`).join('; '),
      amountValue(order.total_amount).toFixed(2),
      order.currency || 'USD',
      fulfillmentStatusLabel(order.displayStatus),
      order.paid_at || order.created_at,
    ])
    const csv = [header, ...body].map((line) => line.map(csvCell).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const averageOrder = stats.total ? stats.revenue / stats.total : 0
  const deliveredRate = stats.total ? Math.round((stats.delivered / stats.total) * 100) : 0
  const recentActivity = rows.slice(0, 4)

  return (
    <div className="admin-dash admin-order-page">
      <header className="admin-dash-header admin-order-header">
        <div className="admin-dash-heading">
          <span className="admin-dash-eyebrow">Orders</span>
          <h1 className="admin-dash-title">Orders</h1>
          <p className="admin-dash-subtitle">Manage purchases, track fulfillment, and keep customers up to date.</p>
        </div>
        <div className="admin-dash-actions">
          <Link href="/admin/orders/payment-issues" className="admin-dash-button admin-dash-button--secondary">
            <AlertTriangle aria-hidden /> Payment issues
          </Link>
          <button type="button" className="admin-dash-button admin-dash-button--secondary" onClick={exportCsv}>
            <ArrowDownToLine aria-hidden /> Export CSV
          </button>
          <Link href="/admin/checkout-demo" className="admin-dash-button admin-dash-button--primary">
            <Plus aria-hidden /> Create order
          </Link>
        </div>
      </header>

      {notice ? <div className={`admin-order-notice is-${notice.type}`} role="status">{notice.text}</div> : null}

      <section className="admin-order-stats" aria-label="Order summary">
        <article className="admin-order-stat">
          <span className="admin-order-stat-icon is-green"><ShoppingBag aria-hidden /></span>
          <div><span>Total orders</span><strong>{stats.total.toLocaleString()}</strong><small>All paid orders</small></div>
        </article>
        <article className="admin-order-stat">
          <span className="admin-order-stat-icon is-amber"><Clock3 aria-hidden /></span>
          <div><span>Pending</span><strong>{stats.pending.toLocaleString()}</strong><small>Needs attention</small></div>
        </article>
        <article className="admin-order-stat">
          <span className="admin-order-stat-icon is-blue"><PackageCheck aria-hidden /></span>
          <div><span>Delivered</span><strong>{stats.delivered.toLocaleString()}</strong><small>{deliveredRate}% fulfillment rate</small></div>
        </article>
        <article className="admin-order-stat">
          <span className="admin-order-stat-icon is-purple"><CircleDollarSign aria-hidden /></span>
          <div><span>Revenue</span><strong>{formatMoney(stats.revenue, 'USD')}</strong><small>{formatMoney(averageOrder, 'USD')} average</small></div>
        </article>
      </section>

      <section className="admin-order-filter-card" aria-label="Filter orders">
        <label className="admin-order-search">
          <Search aria-hidden />
          <span className="sr-only">Search orders</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customers, order numbers, products…" />
        </label>
        <label className="admin-order-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="all">All statuses</option>
            <option value="new_order">New order</option>
            <option value="print_processing">Print processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
          </select>
        </label>
        <label className="admin-order-field">
          <span>Date range</span>
          <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
            <option value="all">All time</option><option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </select>
        </label>
        <label className="admin-order-field">
          <span>Fulfillment</span>
          <select value={fulfillment} onChange={(event) => setFulfillment(event.target.value)}>
            <option value="all">All orders</option><option value="print">Print orders</option>
            <option value="original">Original works</option>
          </select>
        </label>
        <label className="admin-order-field">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
            <option value="high">Highest total</option><option value="low">Lowest total</option>
          </select>
        </label>
      </section>

      <section className="admin-order-table-card">
        <div className="admin-order-table-heading">
          <div><h2>All orders</h2><p>{filtered.length} {filtered.length === 1 ? 'order' : 'orders'} found</p></div>
          <ArrowUpDown aria-hidden />
        </div>
        {visibleRows.length ? (
          <div className="admin-order-table-scroll">
            <table className="admin-order-table">
              <thead><tr>
                <th className="admin-order-check">
                  <input ref={selectAllRef} type="checkbox" aria-label="Select visible orders"
                    checked={visibleRows.length > 0 && selectedVisible === visibleRows.length}
                    onChange={(event) => setSelectedIds((current) => {
                      const next = new Set(current)
                      visibleRows.forEach((row) => {
                        if (event.target.checked) next.add(row.id)
                        else next.delete(row.id)
                      })
                      return next
                    })} />
                </th>
                <th>Customer</th><th>Items</th><th>Ship to</th><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>{visibleRows.map((row) => {
                const item = primaryItem(row.cart_items)
                const date = formatDate(row.paid_at || row.created_at)
                const expanded = expandedId === row.id
                return <Fragment key={row.id}><tr>
                  <td className="admin-order-check"><input type="checkbox" aria-label={`Select ${shortOrderNumber(row)}`}
                    checked={selectedIds.has(row.id)}
                    onChange={(event) => setSelectedIds((current) => {
                      const next = new Set(current)
                      if (event.target.checked) next.add(row.id)
                      else next.delete(row.id)
                      return next
                    })} /></td>
                  <td data-label="Customer"><div className="admin-order-customer">
                    <span className="admin-order-avatar">{initials(row.customer_name)}</span>
                    <span><strong>{row.customer_name?.trim() || 'Guest customer'}</strong><small>{row.customer_email?.trim() || 'No email provided'}</small></span>
                  </div></td>
                  <td data-label="Items"><div className="admin-order-item">
                    <span className="admin-order-thumb">{item.image ? <Image src={item.image} alt="" width={34} height={34} unoptimized /> : <ShoppingBag aria-hidden />}</span>
                    <span><strong>{item.name}</strong><small>{item.detail}</small></span>
                  </div></td>
                  <td data-label="Ship to">{row.delivery ? (
                    <button type="button" className="admin-order-ship" aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : row.id)}>
                      <MapPin aria-hidden />
                      <span><strong>{row.delivery.summary || 'View address'}</strong><small>{expanded ? 'Hide details' : 'View details'}</small></span>
                    </button>
                  ) : <span className="admin-order-ship-empty">No address</span>}</td>
                  <td data-label="Order"><strong className="admin-order-number">{shortOrderNumber(row)}</strong></td>
                  <td data-label="Date"><span className="admin-order-date"><strong>{date.date}</strong><small>{date.time}</small></span></td>
                  <td data-label="Total"><strong>{formatMoney(row.total_amount, row.currency)}</strong></td>
                  <td data-label="Status"><label className={`admin-order-status is-${row.displayStatus}`}>
                    <span className="sr-only">Status for {shortOrderNumber(row)}</span>
                    <select value={row.displayStatus} disabled={savingId === row.id}
                      onChange={(event) => void updateStatus(row.id, event.target.value as FulfillmentStatus)}>
                      {allowedFulfillmentStatuses(row.hasPrint).map((value) => <option key={value} value={value}>{fulfillmentStatusLabel(value)}</option>)}
                    </select>
                  </label></td>
                  <td className="admin-order-actions">
                    {row.customer_email ? <a href={`mailto:${row.customer_email}`} aria-label={`Email ${row.customer_name || 'customer'}`}><Mail aria-hidden /></a> : null}
                    <button type="button" aria-label={`Copy order ${shortOrderNumber(row)}`} onClick={() => {
                      void navigator.clipboard.writeText(orderNumber(row))
                      setNotice({ type: 'ok', text: 'Order number copied.' })
                    }}><Copy aria-hidden /></button>
                    <RowActionsMenu label={`Actions for ${shortOrderNumber(row)}`} actions={[
                      { label: 'Mark as new', onSelect: () => void updateStatus(row.id, 'new_order'), disabled: savingId === row.id },
                      ...(row.hasPrint ? [{ label: 'Send to print', onSelect: () => void updateStatus(row.id, 'print_processing' as FulfillmentStatus), disabled: savingId === row.id }] : []),
                      { label: 'Mark as shipped', onSelect: () => void updateStatus(row.id, 'shipped'), disabled: savingId === row.id },
                      { label: 'Mark as delivered', onSelect: () => void updateStatus(row.id, 'delivered'), disabled: savingId === row.id },
                    ]} />
                  </td>
                </tr>
                {expanded && row.delivery ? <tr className="admin-order-detail-row">
                  <td colSpan={9}>
                    <div className="admin-order-delivery">
                      <div>
                        <span className="admin-order-delivery-label">Deliver to</span>
                        <address>
                          {row.delivery.recipient ? <strong>{row.delivery.recipient}</strong> : null}
                          {row.delivery.addressLines.map((line) => <span key={line}>{line}</span>)}
                        </address>
                      </div>
                      <div>
                        <span className="admin-order-delivery-label">Contact</span>
                        <p>{row.delivery.phone ? <a href={`tel:${row.delivery.phone}`}>{row.delivery.phone}</a> : 'No phone'}</p>
                        <p>{row.customer_email || 'No email'}</p>
                      </div>
                      <button type="button" className="admin-dash-button admin-dash-button--secondary" onClick={() => {
                        void navigator.clipboard.writeText(deliveryAsText(row.delivery!))
                        setNotice({ type: 'ok', text: 'Delivery address copied.' })
                      }}><Copy aria-hidden /> Copy address</button>
                    </div>
                  </td>
                </tr> : null}</Fragment>
              })}</tbody>
            </table>
          </div>
        ) : <div className="admin-order-empty"><Search aria-hidden /><h3>No orders found</h3><p>Try changing or clearing the current filters.</p></div>}
        <footer className="admin-order-pagination">
          <span>Showing {filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
          <div><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft aria-hidden /> Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight aria-hidden /></button></div>
        </footer>
      </section>

      <section className="admin-order-bottom-grid">
        <article className="admin-order-panel"><header><div><span className="admin-dash-eyebrow">Performance</span><h2>Order insights</h2></div><CircleDollarSign aria-hidden /></header>
          <div className="admin-order-insights">
            <div><span>Average order value</span><strong>{formatMoney(averageOrder, 'USD')}</strong><small>Across all paid orders</small></div>
            <div><span>Items sold</span><strong>{rows.reduce((sum, row) => sum + itemCount(row.cart_items), 0).toLocaleString()}</strong><small>Total units purchased</small></div>
            <div><span>Fulfillment rate</span><strong>{deliveredRate}%</strong><small>Orders delivered</small></div>
          </div>
        </article>
        <article className="admin-order-panel"><header><div><span className="admin-dash-eyebrow">Live feed</span><h2>Recent order activity</h2></div><CalendarDays aria-hidden /></header>
          <div className="admin-order-activity">{recentActivity.length ? recentActivity.map((row) => {
            const date = formatDate(row.paid_at || row.created_at)
            return <div key={row.id}><span className={`admin-order-activity-icon is-${row.displayStatus}`}>{row.displayStatus === 'delivered' ? <Check aria-hidden /> : row.displayStatus === 'shipped' ? <Truck aria-hidden /> : <ShoppingBag aria-hidden />}</span>
              <p><strong>{row.customer_name || 'A customer'}</strong> placed {shortOrderNumber(row)}<small>{date.date} at {date.time} · {formatMoney(row.total_amount, row.currency)}</small></p></div>
          }) : <p className="admin-order-activity-empty">New order activity will appear here.</p>}</div>
        </article>
      </section>
    </div>
  )
}
