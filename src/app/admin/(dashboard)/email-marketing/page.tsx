'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type SyncType = 'marketing_contacts' | 'abandoned_checkouts' | 'both'

interface ConnectionState {
  loading: boolean
  connected: boolean
  audienceId: string | null
  audienceName: string | null
  storeId: string | null
  storeName: string | null
  storeError: string | null
  warning: string | null
  error: string | null
}

interface SyncState {
  loading: boolean
  lastResult: {
    synced: number
    errors: string[]
  } | null
  error: string | null
}

export default function EmailMarketingPage() {
  const [connection, setConnection] = useState<ConnectionState>({
    loading: true,
    connected: false,
    audienceId: null,
    audienceName: null,
    storeId: null,
    storeName: null,
    storeError: null,
    warning: null,
    error: null,
  })

  const [syncState, setSyncState] = useState<SyncState>({
    loading: false,
    lastResult: null,
    error: null,
  })

  useEffect(() => {
    const fetchConnection = async () => {
      setConnection((prev) => ({ ...prev, loading: true, error: null }))
      try {
        const res = await fetch('/api/admin/mailchimp/connection')
        const data = await res.json()

        if (!res.ok || (data.error && !data.connected)) {
          setConnection({
            loading: false,
            connected: false,
            audienceId: data.audienceId ?? null,
            audienceName: data.audienceName ?? null,
            storeId: data.storeId ?? null,
            storeName: data.storeName ?? null,
            storeError: data.storeError ?? null,
            warning: data.warning ?? null,
            error: data.error || 'Failed to load Mailchimp connection',
          })
          return
        }

        setConnection({
          loading: false,
          connected: !!data.connected,
          audienceId: data.audienceId ?? null,
          audienceName: data.audienceName ?? null,
          storeId: data.storeId ?? null,
          storeName: data.storeName ?? null,
          storeError: data.storeError ?? null,
          warning: data.warning ?? null,
          error: null,
        })
      } catch (err) {
        setConnection({
          loading: false,
          connected: false,
          audienceId: null,
          audienceName: null,
          storeId: null,
          storeName: null,
          storeError: null,
          warning: null,
          error:
            err instanceof Error
              ? err.message
              : 'Failed to load Mailchimp connection',
        })
      }
    }

    fetchConnection()
  }, [])

  const handleSync = async (type: SyncType) => {
    setSyncState({
      loading: true,
      lastResult: null,
      error: null,
    })

    try {
      const res = await fetch('/api/admin/mailchimp/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type }),
      })

      const data = await res.json()

      if (!res.ok || data.error) {
        setSyncState({
          loading: false,
          lastResult: null,
          error: data.error || 'Failed to sync to Mailchimp',
        })
        return
      }

      setSyncState({
        loading: false,
        lastResult: {
          synced: data.synced ?? 0,
          errors: data.errors ?? [],
        },
        error: null,
      })
    } catch (err) {
      setSyncState({
        loading: false,
        lastResult: null,
        error: err instanceof Error ? err.message : 'Failed to sync to Mailchimp',
      })
    }
  }

  const isSyncDisabled =
    !connection.connected || connection.loading || syncState.loading

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div className="admin-dashboard-title-section">
          <h1 className="admin-dashboard-title">Email Marketing</h1>
          <p className="admin-dashboard-subtitle">
            Mailchimp ecommerce store, abandoned cart carts, and audience tags
            for Buyers, VIP Collectors, and Prospects.
          </p>
        </div>
      </div>

      <div className="admin-dashboard-grid">
        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Mailchimp Connection</h3>
          </div>
          <div className="space-y-3">
            {connection.loading ? (
              <p className="text-gray-500 text-sm">Checking connection...</p>
            ) : (
              <>
                <p className="text-sm">
                  Status:{' '}
                  <span
                    className={
                      connection.connected
                        ? 'text-green-600 font-medium'
                        : 'text-red-600 font-medium'
                    }
                  >
                    {connection.connected ? 'Connected' : 'Not connected'}
                  </span>
                </p>
                {connection.audienceName && (
                  <p className="text-sm text-gray-700">
                    Audience:{' '}
                    <span className="font-medium">
                      {connection.audienceName}
                    </span>{' '}
                    <span className="text-gray-500">
                      ({connection.audienceId})
                    </span>
                  </p>
                )}
                {connection.storeId && (
                  <p className="text-sm text-gray-700">
                    Ecommerce store:{' '}
                    <span className="font-medium">
                      {connection.storeName || connection.storeId}
                    </span>{' '}
                    <span className="text-gray-500">({connection.storeId})</span>
                  </p>
                )}
                {connection.warning && (
                  <p className="text-sm text-amber-700">{connection.warning}</p>
                )}
                {connection.storeError && (
                  <p className="text-sm text-red-600">
                    Store: {connection.storeError}
                  </p>
                )}
                {connection.error && (
                  <p className="text-sm text-red-600">{connection.error}</p>
                )}
                {!connection.connected && (
                  <div className="mt-3 text-sm text-gray-600 space-y-1">
                    <p>Set these environment variables:</p>
                    <ul className="list-disc list-inside">
                      <li>
                        <code>MAILCHIMP_API_KEY</code>
                      </li>
                      <li>
                        <code>MAILCHIMP_SERVER_PREFIX</code> (e.g.{' '}
                        <code>us2</code>)
                      </li>
                      <li>
                        <code>MAILCHIMP_AUDIENCE_ID</code>
                      </li>
                      <li>
                        <code>MAILCHIMP_STORE_ID</code> (optional, default{' '}
                        <code>kader-boly-art</code>)
                      </li>
                      <li>
                        <code>NEXT_PUBLIC_SITE_URL</code> (for checkout links in
                        abandoned cart emails)
                      </li>
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Sync to Mailchimp</h3>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Marketing sync upserts contacts and applies tags (
              <strong>Buyer</strong>, <strong>VIP Collectors</strong>,{' '}
              <strong>Prospect</strong>). Abandoned sync pushes ecommerce{' '}
              <strong>carts</strong> (with line items) so Mailchimp Abandoned Cart
              journeys can include product data.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="admin-button-primary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSyncDisabled}
                onClick={() => handleSync('marketing_contacts')}
              >
                {syncState.loading ? 'Syncing…' : 'Sync Contacts + Tags'}
              </button>
              <button
                type="button"
                className="admin-button-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSyncDisabled}
                onClick={() => handleSync('abandoned_checkouts')}
              >
                {syncState.loading ? 'Syncing…' : 'Sync Abandoned Carts'}
              </button>
              <button
                type="button"
                className="admin-button-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSyncDisabled}
                onClick={() => handleSync('both')}
              >
                {syncState.loading ? 'Syncing…' : 'Sync Both'}
              </button>
            </div>
            {syncState.error && (
              <p className="text-sm text-red-600">{syncState.error}</p>
            )}
            {syncState.lastResult && (
              <div className="text-sm text-gray-700">
                <p className="font-medium">
                  Synced {syncState.lastResult.synced} records to Mailchimp.
                </p>
                {syncState.lastResult.errors.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-red-600">
                      View {syncState.lastResult.errors.length} errors
                    </summary>
                    <ul className="mt-1 list-disc list-inside text-xs text-red-600 max-h-40 overflow-auto">
                      {syncState.lastResult.errors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Audience Segments (tags)</h3>
          </div>
          <div className="space-y-2 text-sm text-gray-600">
            <p>
              Create segments in Mailchimp from these tags (applied automatically):
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>Buyers</strong> — tag <code>Buyer</code> (any purchase)
              </li>
              <li>
                <strong>VIP Collectors</strong> — tag{' '}
                <code>VIP Collectors</code> ($1,000+ lifetime spend)
              </li>
              <li>
                <strong>Prospects</strong> — tag <code>Prospect</code>{' '}
                (newsletter signups). Optionally exclude contacts tagged{' '}
                <code>Buyer</code>.
              </li>
            </ul>
          </div>
        </div>

        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Abandonment Remarketing</h3>
          </div>
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              When a checkout is abandoned (with email), we create a Mailchimp
              ecommerce cart with product lines and a checkout URL. When the
              customer purchases, that cart is deleted so the abandoned-cart
              email is canceled, and an order is recorded.
            </p>
            <p>
              In Mailchimp, create a Customer Journey with the{' '}
              <strong>Abandons cart</strong> shopping trigger and select this
              connected store. See{' '}
              <a
                href="https://mailchimp.com/help/create-abandoned-cart-customer-journey/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Mailchimp abandoned cart setup
              </a>
              .
            </p>
            <p>
              Monitor funnel stats in{' '}
              <Link
                href="/admin/analytics/sales"
                className="text-blue-600 hover:underline"
              >
                Sales Analytics → Abandoned Cart
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
