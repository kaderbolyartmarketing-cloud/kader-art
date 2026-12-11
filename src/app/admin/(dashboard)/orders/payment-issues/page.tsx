import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getCurrentAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const PAGE_LIMIT = 200

type PaymentAttemptRow = {
  id: string
  square_order_id: string | null
  square_payment_id: string | null
  outcome: 'declined' | 'failed' | 'canceled' | 'error'
  source: 'checkout' | 'webhook'
  http_status: number | null
  error_code: string
  error_category: string
  error_detail: string | null
  amount: number | string | null
  currency: string | null
  customer_email: string | null
  created_at: string
}

const OUTCOME_LABELS: Record<PaymentAttemptRow['outcome'], string> = {
  declined: 'Declined',
  failed: 'Failed',
  canceled: 'Canceled',
  error: 'System error',
}

/** `CVV_FAILURE` -> `CVV failure`. Keeps the raw code available separately. */
function readableCode(code: string): string {
  const words = code.toLowerCase().replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1).replace(/\bcvv\b/, 'CVV').replace(/\bavs\b/, 'AVS')
}

function formatMoney(amount: number | string | null, currency: string | null): string {
  if (amount === null || amount === undefined) return '—'
  const value = typeof amount === 'number' ? amount : Number.parseFloat(amount)
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'USD').toUpperCase() }).format(value)
}

function formatWhen(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(parsed)
}

function shortId(id: string | null): string {
  return id ? `#${id.slice(-8).toUpperCase()}` : '—'
}

export default async function PaymentIssuesPage() {
  const admin = await getCurrentAdmin()
  if (!admin) {
    redirect('/admin/login')
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('payment_attempts')
    .select(
      'id, square_order_id, square_payment_id, outcome, source, http_status, error_code, error_category, error_detail, amount, currency, customer_email, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(PAGE_LIMIT)

  if (error) {
    console.error('Admin payment issues query:', error)
  }

  const attempts = (data ?? []) as PaymentAttemptRow[]

  return (
    <div className="admin-dash admin-order-page">
      <header className="admin-dash-header admin-order-header">
        <div className="admin-dash-heading">
          <span className="admin-dash-eyebrow">Orders</span>
          <h1 className="admin-dash-title">Payment issues</h1>
          <p className="admin-dash-subtitle">
            Payments that did not go through, with the reason Square gave. Reach out to customers who
            may still want to buy.
          </p>
        </div>
        <div className="admin-dash-actions">
          <Link href="/admin/orders" className="admin-dash-button admin-dash-button--secondary">
            <ArrowLeft aria-hidden /> Back to orders
          </Link>
        </div>
      </header>

      {error ? (
        <div className="admin-order-notice is-warn" role="status">
          Could not load payment issues. Make sure migration 027 has been applied in Supabase.
        </div>
      ) : null}

      <section className="admin-order-table-card">
        <div className="admin-order-table-heading">
          <div>
            <h2>Recent failures</h2>
            <p>
              {attempts.length} {attempts.length === 1 ? 'attempt' : 'attempts'}
              {attempts.length === PAGE_LIMIT ? ` (latest ${PAGE_LIMIT})` : ''}
            </p>
          </div>
        </div>
        {attempts.length ? (
          <div className="admin-order-table-scroll">
            <table className="admin-order-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Reason</th>
                  <th>Result</th>
                  <th>Order</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => (
                  <tr key={attempt.id}>
                    <td data-label="When">{formatWhen(attempt.created_at)}</td>
                    <td data-label="Customer">
                      {attempt.customer_email ? (
                        <a href={`mailto:${attempt.customer_email}`}>{attempt.customer_email}</a>
                      ) : (
                        'No email provided'
                      )}
                    </td>
                    <td data-label="Amount">
                      <strong>{formatMoney(attempt.amount, attempt.currency)}</strong>
                    </td>
                    <td data-label="Reason">
                      <span className="admin-order-item">
                        <span>
                          <strong>{readableCode(attempt.error_code)}</strong>
                          <small>{attempt.error_detail || attempt.error_code}</small>
                        </span>
                      </span>
                    </td>
                    <td data-label="Result">
                      {OUTCOME_LABELS[attempt.outcome]}
                      <small> · {attempt.source === 'webhook' ? 'Square webhook' : 'Checkout'}</small>
                    </td>
                    <td data-label="Order">
                      <strong className="admin-order-number">{shortId(attempt.square_order_id)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-order-empty">
            <h3>No payment issues</h3>
            <p>Failed and declined payments will appear here.</p>
          </div>
        )}
      </section>
    </div>
  )
}
