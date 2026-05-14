'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  allowedFulfillmentStatuses,
  formatCartItemsSummary,
  fulfillmentStatusLabel,
  normalizeFulfillmentStatus,
  orderHasPrintItems,
  type FulfillmentStatus,
} from '@/lib/orders/fulfillment-status'

export type AdminOrderRow = {
  id: string
  square_order_id: string | null
  customer_name: string | null
  customer_email: string | null
  cart_items: unknown
  total_amount: number | string | null
  currency: string | null
  fulfillment_status: string | null
  status: string
  paid_at: string | null
  created_at: string
}

function formatMoney(amount: number | string | null, currency: string | null): string {
  const n = typeof amount === 'number' ? amount : Number.parseFloat(String(amount ?? 0))
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'USD').toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0)
}

export default function OrdersClient({ initialOrders }: { initialOrders: AdminOrderRow[] }) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null)

  const rowsWithFlags = useMemo(
    () =>
      orders.map((o) => ({
        ...o,
        hasPrint: orderHasPrintItems(o.cart_items),
        displayStatus: normalizeFulfillmentStatus(o.fulfillment_status),
      })),
    [orders]
  )

  const updateStatus = async (orderId: string, next: FulfillmentStatus) => {
    setSavingId(orderId)
    setNotice(null)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fulfillment_status: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNotice({ type: 'warn', text: typeof data.error === 'string' ? data.error : 'Update failed' })
        return
      }
      if (data.unchanged) {
        return
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, fulfillment_status: next } : o))
      )
      if (data.emailSent) {
        setNotice({ type: 'ok', text: 'Status saved and customer was emailed.' })
      } else if (data.emailError) {
        setNotice({
          type: 'warn',
          text: `Status saved, but email could not be sent: ${data.emailError}`,
        })
      } else {
        setNotice({
          type: 'warn',
          text: 'Status saved. No customer email on file, so no email was sent.',
        })
      }
    } catch {
      setNotice({ type: 'warn', text: 'Network error while saving.' })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="admin-orders">
      <div className="admin-orders-header">
        <div>
          <h1 className="admin-orders-title">Orders</h1>
          <p className="admin-orders-subtitle">
            Paid orders — update fulfillment status; customers receive an email when the status changes.
          </p>
        </div>
        <Link href="/admin" className="admin-orders-back">
          ← Dashboard
        </Link>
      </div>

      {notice && (
        <div
          className={notice.type === 'ok' ? 'admin-orders-banner ok' : 'admin-orders-banner warn'}
          role="status"
        >
          {notice.text}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="admin-orders-empty">
          <p>No paid orders yet.</p>
        </div>
      ) : (
        <div className="admin-orders-table-wrap">
          <table className="admin-orders-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Items</th>
                <th>Order #</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rowsWithFlags.map((row) => (
                <tr key={row.id}>
                  <td data-label="Customer">
                    <div className="admin-orders-customer-name">{row.customer_name?.trim() || '—'}</div>
                    <div className="admin-orders-customer-email">{row.customer_email?.trim() || '—'}</div>
                  </td>
                  <td data-label="Items" className="admin-orders-items">
                    {formatCartItemsSummary(row.cart_items)}
                  </td>
                  <td data-label="Order #">
                    <code className="admin-orders-code">{row.square_order_id || row.id}</code>
                  </td>
                  <td data-label="Total">{formatMoney(row.total_amount, row.currency)}</td>
                  <td data-label="Status">
                    <select
                      className="admin-orders-select"
                      aria-label={`Status for order ${row.square_order_id || row.id}`}
                      value={row.displayStatus}
                      disabled={savingId === row.id}
                      onChange={(e) => {
                        const v = e.target.value as FulfillmentStatus
                        void updateStatus(row.id, v)
                      }}
                    >
                      {allowedFulfillmentStatuses(row.hasPrint).map((s) => (
                        <option key={s} value={s}>
                          {fulfillmentStatusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
