'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type SyncType = 'marketing_contacts' | 'abandoned_checkouts' | 'both'

interface ConnectionState {
  loading: boolean
  connected: boolean
  audienceId: string | null
  audienceName: string | null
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

        if (!res.ok || data.error) {
          setConnection({
            loading: false,
            connected: false,
            audienceId: data.audienceId ?? null,
            audienceName: data.audienceName ?? null,
            error: data.error || 'Failed to load Mailchimp connection',
          })
          return
        }

        setConnection({
          loading: false,
          connected: !!data.connected,
          audienceId: data.audienceId ?? null,
          audienceName: data.audienceName ?? null,
          error: null,
        })
      } catch (err) {
        setConnection({
          loading: false,
          connected: false,
          audienceId: null,
          audienceName: null,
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
            Connect Mailchimp and sync marketing contacts and abandoned checkouts
            for powerful remarketing campaigns.
          </p>
        </div>
      </div>

      <div className="admin-dashboard-grid">
        {/* Connection status card */}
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
                {!connection.audienceName && connection.audienceId && (
                  <p className="text-sm text-gray-700">
                    Audience ID:{' '}
                    <span className="font-mono">{connection.audienceId}</span>
                  </p>
                )}
                {connection.error && (
                  <p className="text-sm text-red-600">{connection.error}</p>
                )}
                {!connection.connected && (
                  <div className="mt-3 text-sm text-gray-600 space-y-1">
                    <p>
                      To enable Mailchimp integration, set the following
                      environment variables:
                    </p>
                    <ul className="list-disc list-inside">
                      <li>
                        <code>MAILCHIMP_API_KEY</code>
                      </li>
                      <li>
                        <code>MAILCHIMP_SERVER_PREFIX</code> (e.g.{' '}
                        <code>us2</code>)
                      </li>
                      <li>
                        <code>MAILCHIMP_AUDIENCE_ID</code> (your primary list /
                        audience ID)
                      </li>
                    </ul>
                    <p>
                      Optionally, you can override the audience ID via the{' '}
                      <code>mailchimp_audience_id</code> key in{' '}
                      <code>site_settings</code>.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sync card */}
        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Sync to Mailchimp</h3>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Sync contacts from your store into Mailchimp for ongoing campaigns
              and abandoned cart recovery. Only contacts with marketing consent
              are included.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="admin-button-primary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSyncDisabled}
                onClick={() => handleSync('marketing_contacts')}
              >
                {syncState.loading ? 'Syncing…' : 'Sync Marketing Contacts'}
              </button>
              <button
                type="button"
                className="admin-button-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSyncDisabled}
                onClick={() => handleSync('abandoned_checkouts')}
              >
                {syncState.loading ? 'Syncing…' : 'Sync Abandoned Checkouts'}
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
                  Synced {syncState.lastResult.synced} contacts to Mailchimp.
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

        {/* Abandonment remarketing info */}
        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Abandonment Remarketing</h3>
          </div>
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              Abandoned checkouts with marketing consent are stored in your{' '}
              <code>abandoned_checkouts</code> table. When you sync them to
              Mailchimp, those emails become part of your audience so you can
              trigger abandoned cart flows.
            </p>
            <p>
              In Mailchimp, create an automation that starts when a contact is
              added to this audience (or when a specific tag/segment is
              updated), and design your reminder sequence there.
            </p>
            <p>
              You can monitor abandoned cart performance in{' '}
              <Link
                href="/admin/analytics/sales"
                className="text-blue-600 hover:underline"
              >
                Sales Analytics
              </Link>{' '}
              under the <span className="font-medium">Abandoned Cart</span> tab.
            </p>
            <p>
              To export a CSV of high-value customers for other campaigns, use
              the{' '}
              <code>/api/admin/marketing-contacts/export</code> endpoint or
              connect your BI tooling.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

