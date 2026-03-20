'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { formatNumber, formatDuration } from '../../../../../lib/analytics/queries'

const tabs = [
  { id: 'site-content', name: 'Site Content' },
  { id: 'activity-log', name: 'Activity Log' },
  { id: 'form-button', name: 'Form & Button Conversions' },
  { id: 'site-search', name: 'Site Search Keywords' },
  { id: 'rss-subscribers', name: 'RSS Subscribers' },
]

export default function EngagementAnalytics() {
  const [activeTab, setActiveTab] = useState('site-content')
  const [showInfoCard, setShowInfoCard] = useState(true)
  const [period, setPeriod] = useState('Last 30 Days')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [engagementData, setEngagementData] = useState<any>(null)
  
  useEffect(() => {
    const fetchEngagementData = async () => {
      if (activeTab !== 'site-content') return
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
  }, [activeTab, period])
  
  const calculateBarHeight = (value: number, maxValue: number) => {
    if (maxValue === 0) return 0
    return (value / maxValue) * 100
  }

  return (
    <div className="admin-engagement">
      {/* Header */}
      <div className="admin-engagement-header">
        <h1 className="admin-engagement-title">Engagement</h1>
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

      {/* Tabs */}
      <div className="admin-engagement-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`admin-engagement-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.name}
          </button>
        ))}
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
        {!loading && !error && engagementData && (
          <>
            {/* Page Averages */}
            <div className="admin-engagement-averages">
              <h3 className="admin-engagement-averages-title">Your Page Averages</h3>
              <p className="admin-engagement-averages-subtitle">
                We take the average of all your pages with at least one view. This is an indicator of your overall site performance.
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
                const maxViews = Math.max(...topPages.map((p: any) => p.value), 1)
                const yAxisMax = Math.ceil(maxViews / 500) * 500
                return (
                  <div className="admin-engagement-bar-chart">
                    <div className="admin-engagement-bar-chart-y-axis">
                      <span>{formatNumber(yAxisMax * 0.75)}</span>
                      <span>{formatNumber(yAxisMax * 0.5)}</span>
                      <span>{formatNumber(yAxisMax * 0.25)}</span>
                      <span>0</span>
                    </div>
                    <div className="admin-engagement-bar-chart-bars">
                      {topPages.map((bar: any, i: number) => (
                        <div key={i} className="admin-engagement-bar-item">
                          <div className="admin-engagement-bar-wrapper">
                            <div 
                              className="admin-engagement-bar" 
                              style={{ height: `${bar.height}%` }}
                            ></div>
                          </div>
                          <div className="admin-engagement-bar-label">{bar.label}</div>
                          <div className="admin-engagement-bar-value">{formatNumber(bar.value)}</div>
                        </div>
                      ))}
                    </div>
                    <div className="admin-engagement-bar-chart-x-label">PAGE</div>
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

