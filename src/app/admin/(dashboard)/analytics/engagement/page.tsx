'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { formatNumber, formatDuration } from '../../../../../lib/analytics/queries'
import { AnalyticsDataSourceNote } from '../../../../../components/admin/analytics-data-source-note'

type EngagementTab = 'site-content' | 'form-button'

export default function EngagementAnalytics() {
  const [activeTab, setActiveTab] = useState<EngagementTab>('site-content')
  const [showInfoCard, setShowInfoCard] = useState(true)
  const [period, setPeriod] = useState('Last 30 Days')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [engagementData, setEngagementData] = useState<any>(null)
  
  useEffect(() => {
    const fetchEngagementData = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/engagement?period=${encodeURIComponent(period)}`)
        if (!res.ok) throw new Error('Failed to fetch engagement data')
        const data = await res.json()
        setEngagementData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchEngagementData()
  }, [period])

  return (
    <div className="admin-engagement">
      {/* Header */}
      <div className="admin-engagement-header">
        <div>
          <h1 className="admin-engagement-title">Engagement</h1>
          <AnalyticsDataSourceNote />
        </div>
        <div className="admin-engagement-header-right">
          <select 
            className="admin-filter-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option>Last 7 days</option>
            <option>Last 30 Days</option>
            <option>Last 3 months</option>
            <option>Last 6 months</option>
          </select>
          <button className="admin-icon-button">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 16v-4M12 8h.01"/>
            </svg>
          </button>
          <button className="admin-currency-button">$ USD</button>
        </div>
      </div>

      <p className="admin-engagement-subtitle">
        First-party events only. Form and button metrics use <code className="text-xs bg-gray-100 px-1 rounded">form_submit</code> /{' '}
        <code className="text-xs bg-gray-100 px-1 rounded">button_click</code>; scroll milestones use{' '}
        <code className="text-xs bg-gray-100 px-1 rounded">scroll_depth</code>. Add{' '}
        <code className="text-xs bg-gray-100 px-1 rounded">data-analytics-button=&quot;id&quot;</code> on elements to count clicks.
      </p>

      <div className="admin-engagement-tabs">
        <button
          type="button"
          className={`admin-engagement-tab ${activeTab === 'site-content' ? 'active' : ''}`}
          onClick={() => setActiveTab('site-content')}
        >
          Site Content
        </button>
        <button
          type="button"
          className={`admin-engagement-tab ${activeTab === 'form-button' ? 'active' : ''}`}
          onClick={() => setActiveTab('form-button')}
        >
          Form &amp; Button Conversions
        </button>
      </div>

      {/* Content */}
      <div className="admin-engagement-content">
        {/* Info Card */}
        {showInfoCard && (
          <div className="admin-engagement-info-card">
            <button 
              className="admin-engagement-info-close"
              onClick={() => setShowInfoCard(false)}
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="admin-engagement-info-title">How engaging is your content?</h3>
            <p className="admin-engagement-info-text">
              When your content is engaging, visitors tend to stick around. If they don&apos;t find what they&apos;re looking for they can leave quickly. Get a sense of your audience&apos;s interests by examining content on pages where they spend the most time.
            </p>
            <button className="admin-engagement-info-link">
              LEARN MORE
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 17L17 7M17 7H7M17 7v10"/>
              </svg>
            </button>
          </div>
        )}

        {loading && <div className="p-8 text-center">Loading...</div>}
        {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
        {!loading && !error && engagementData && activeTab === 'form-button' && (
          <>
            <div className="admin-engagement-averages">
              <h3 className="admin-engagement-averages-title">Interactions</h3>
              <p className="admin-engagement-averages-subtitle">
                Totals in the selected period (scroll milestones fire at 25%, 50%, 75%, and 100% of page height).
              </p>
              <div className="admin-engagement-averages-grid">
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Form submits</div>
                  <div className="admin-engagement-average-value">
                    {formatNumber(engagementData.interactionTotals?.form_submits ?? 0)}
                  </div>
                </div>
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Button clicks (tracked)</div>
                  <div className="admin-engagement-average-value">
                    {formatNumber(engagementData.interactionTotals?.button_clicks ?? 0)}
                  </div>
                </div>
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Scroll milestones</div>
                  <div className="admin-engagement-average-value">
                    {formatNumber(engagementData.interactionTotals?.scroll_milestones ?? 0)}
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-engagement-table-section">
              <div className="admin-engagement-table-header">
                <h3 className="admin-engagement-table-title">Scroll depth (aggregate)</h3>
              </div>
              <div className="admin-engagement-table">
                <table>
                  <thead>
                    <tr>
                      <th className="text-left">Depth</th>
                      <th className="text-right">Events</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(engagementData.scrollDepthSummary || []).map((row: { depth_percent: number; count: number }) => (
                      <tr key={row.depth_percent}>
                        <td>{row.depth_percent}%</td>
                        <td className="text-right">{row.count.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-engagement-table-section">
              <div className="admin-engagement-table-header">
                <h3 className="admin-engagement-table-title">Forms</h3>
              </div>
              <div className="admin-engagement-table">
                <table>
                  <thead>
                    <tr>
                      <th className="text-left">Form name</th>
                      <th className="text-right">Submits</th>
                      <th className="text-left">Last page</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(engagementData.formConversions || []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-gray-500 py-4">
                          No form submissions in this period yet.
                        </td>
                      </tr>
                    ) : (
                      engagementData.formConversions.map((f: { form_name: string; count: number; last_page_path: string }) => (
                        <tr key={f.form_name}>
                          <td>{f.form_name}</td>
                          <td className="text-right">{f.count.toLocaleString()}</td>
                          <td className="text-gray-600 text-sm">{f.last_page_path}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-engagement-table-section">
              <div className="admin-engagement-table-header">
                <h3 className="admin-engagement-table-title">Buttons</h3>
              </div>
              <div className="admin-engagement-table">
                <table>
                  <thead>
                    <tr>
                      <th className="text-left">Button id</th>
                      <th className="text-right">Clicks</th>
                      <th className="text-left">Label / page</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(engagementData.buttonClicks || []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-gray-500 py-4">
                          No tracked button clicks. Add data-analytics-button attributes on storefront elements.
                        </td>
                      </tr>
                    ) : (
                      engagementData.buttonClicks.map(
                        (b: { button_id: string; count: number; label?: string; last_page_path: string }) => (
                          <tr key={b.button_id}>
                            <td>{b.button_id}</td>
                            <td className="text-right">{b.count.toLocaleString()}</td>
                            <td className="text-gray-600 text-sm">
                              {b.label ? `${b.label} · ` : ''}
                              {b.last_page_path}
                            </td>
                          </tr>
                        )
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        {!loading && !error && engagementData && activeTab === 'site-content' && (
          <>
            {/* Page Averages */}
            <div className="admin-engagement-averages">
              <h3 className="admin-engagement-averages-title">Your Page Averages</h3>
              <p className="admin-engagement-averages-subtitle">
                We take the average of all your pages with at least one view. Time on page prefers{' '}
                <strong>measured</strong> samples from <code className="text-xs bg-gray-100 px-1 rounded">time_on_page</code> events when
                available ({engagementData.pageAverages?.time_on_page_source === 'measured' ? 'using measured' : 'using session duration'}).
              </p>
              <div className="admin-engagement-averages-grid">
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Time on Page</div>
                  <div className="admin-engagement-average-value">{Math.round(engagementData.pageAverages.time_on_page)}s</div>
                </div>
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Bounce Rate</div>
                  <div className="admin-engagement-average-value">{engagementData.pageAverages.bounce_rate.toFixed(2)}%</div>
                </div>
                <div className="admin-engagement-average-item">
                  <div className="admin-engagement-average-label">Exit Rate</div>
                  <div className="admin-engagement-average-value">{engagementData.pageAverages.exit_rate.toFixed(2)}%</div>
                </div>
              </div>
            </div>

            {/* Top Pageviews Chart */}
            <div className="admin-engagement-chart-section">
              <div className="admin-engagement-chart-header">
                <h3 className="admin-engagement-chart-title">Top Pageviews</h3>
                <div className="admin-engagement-chart-info">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01"/>
                  </svg>
                </div>
              </div>
              <div className="admin-engagement-chart-meta">
                {new Date(engagementData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(engagementData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(engagementData.totalPageviews)} Total
              </div>
              
              {(() => {
                const topPages = engagementData.topPagesChart || []
                const maxViews = Math.max(...topPages.map((p: { value: number }) => p.value), 1)

                if (topPages.length === 0) {
                  return (
                    <p className="admin-engagement-chart-empty">
                      No pageviews recorded in this period yet.
                    </p>
                  )
                }

                return (
                  <div className="admin-engagement-hbar-list">
                    {topPages.map((page: { label: string; path?: string; value: number }, i: number) => {
                      const pct = maxViews > 0 ? (page.value / maxViews) * 100 : 0
                      return (
                        <div
                          key={page.path || `${page.label}-${i}`}
                          className="admin-engagement-hbar-row"
                        >
                          <div className="admin-engagement-hbar-label">
                            <span className="admin-engagement-hbar-title" title={page.label}>
                              {page.label}
                            </span>
                            {page.path ? (
                              <span className="admin-engagement-hbar-path" title={page.path}>
                                {page.path}
                              </span>
                            ) : null}
                          </div>
                          <div className="admin-engagement-hbar-track" aria-hidden>
                            <div
                              className="admin-engagement-hbar-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="admin-engagement-hbar-value">
                            {formatNumber(page.value)}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>

            {/* All Pages Table */}
            <div className="admin-engagement-table-section">
              <div className="admin-engagement-table-header">
                <h3 className="admin-engagement-table-title">All Pages with Views</h3>
              </div>
              <div className="admin-engagement-table-meta">
                {new Date(engagementData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(engagementData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(engagementData.totalPageviews)} Total
              </div>

              <div className="admin-engagement-table">
                <table>
                  <thead>
                    <tr>
                      <th className="text-left">
                        Page
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 9l6 6 6-6"/>
                        </svg>
                      </th>
                      <th className="text-right">
                        Views
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 9l6 6 6-6"/>
                        </svg>
                      </th>
                      <th className="text-right">Time on Page</th>
                      <th className="text-right">Bounce Rate</th>
                      <th className="text-right">Exit Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {engagementData.pagesTable.map((page: any, i: number) => (
                      <tr key={i}>
                        <td className="admin-engagement-table-page">
                          <span>{page.title}</span>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M7 17L17 7M17 7H7M17 7v10"/>
                          </svg>
                          <div className="admin-engagement-table-path">{page.path}</div>
                        </td>
                        <td className="text-right">{page.views.toLocaleString()}</td>
                        <td className="text-right">{formatDuration(page.time_on_page)}</td>
                        <td className="text-right">{page.bounce_rate.toFixed(2)}%</td>
                        <td className="text-right">{page.exit_rate.toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

