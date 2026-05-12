'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import {
  formatNumber,
  formatCurrency,
  generateXAxisLabels,
  generateLinePath,
  toYmdLocal,
} from '../../../../../lib/analytics/queries'
import {
  buildAdminAnalyticsQueryString,
  buildAdminAnalyticsPeriodQueryString,
  type ChartTimeMode,
} from '../../../../../lib/analytics/admin-analytics-query'
import { AnalyticsChartTimeControls } from '../../../../../components/admin/analytics-chart-time-controls'
import { AnalyticsTabSkeleton, AnalyticsRefreshWrap } from '../../../../../components/admin/analytics-tab-status'
import { AnalyticsDataSourceNote } from '../../../../../components/admin/analytics-data-source-note'
import { GeographyVisitsMap } from '../../../../../components/admin/geography-visits-map'
import { AnalyticsChartXScroll } from '../../../../../components/admin/analytics-chart-x-scroll'

type TabId = 'traffic' | 'traffic-sources' | 'search-keywords' | 'geography'
type TrafficSourceFilter = 'all' | 'direct' | 'social' | 'search' | 'email' | 'referral'

const tabs: { id: TabId; name: string }[] = [
  { id: 'traffic', name: 'Traffic' },
  { id: 'traffic-sources', name: 'Traffic Sources' },
  { id: 'search-keywords', name: 'Search Keywords' },
  { id: 'geography', name: 'Geography' },
]

export default function TrafficAnalytics() {
  const [activeTab, setActiveTab] = useState<TabId>('traffic')
  const [period, setPeriod] = useState('Last 30 Days')
  const [chartTimeMode, setChartTimeMode] = useState<ChartTimeMode>('daily')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [customSeriesBucket, setCustomSeriesBucket] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [trafficSourceFilter, setTrafficSourceFilter] = useState<TrafficSourceFilter>('all')
  const [trafficFetching, setTrafficFetching] = useState(true)
  const [trafficError, setTrafficError] = useState<string | null>(null)
  const [sourcesFetching, setSourcesFetching] = useState(false)
  const [sourcesError, setSourcesError] = useState<string | null>(null)
  const [keywordsFetching, setKeywordsFetching] = useState(false)
  const [keywordsError, setKeywordsError] = useState<string | null>(null)
  const [geoFetching, setGeoFetching] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  
  // Traffic tab data
  const [trafficData, setTrafficData] = useState<any>(null)
  const [sourcesData, setSourcesData] = useState<any>(null)
  const [keywordsData, setKeywordsData] = useState<any>(null)
  const [geographyData, setGeographyData] = useState<any>(null)

  const apiGranularity =
    chartTimeMode === 'custom' ? customSeriesBucket : chartTimeMode

  useEffect(() => {
    if (chartTimeMode !== 'custom') return
    if (customStart && customEnd) return
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - 14)
    setCustomStart(toYmdLocal(start))
    setCustomEnd(toYmdLocal(end))
  }, [chartTimeMode, customStart, customEnd])
  useEffect(() => {
    if (activeTab !== 'traffic') return
    let cancelled = false
    setTrafficFetching(true)
    setTrafficError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/traffic?${q}`)
        if (!res.ok) throw new Error('Failed to fetch traffic data')
        const data = await res.json()
        if (!cancelled) {
          setTrafficData(data)
          setTrafficError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setTrafficError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setTrafficFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  useEffect(() => {
    if (activeTab !== 'traffic-sources') return
    let cancelled = false
    setSourcesFetching(true)
    setSourcesError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/traffic/sources?${q}`)
        if (!res.ok) throw new Error('Failed to fetch sources data')
        const data = await res.json()
        if (!cancelled) {
          setSourcesData(data)
          setSourcesError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setSourcesError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setSourcesFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  useEffect(() => {
    if (activeTab !== 'search-keywords') return
    let cancelled = false
    setKeywordsFetching(true)
    setKeywordsError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/traffic/keywords?${q}`)
        if (!res.ok) throw new Error('Failed to fetch keywords data')
        const data = await res.json()
        if (!cancelled) {
          setKeywordsData(data)
          setKeywordsError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setKeywordsError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setKeywordsFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  useEffect(() => {
    if (activeTab !== 'geography') return
    let cancelled = false
    setGeoFetching(true)
    setGeoError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsPeriodQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
        })
        const res = await fetch(`/api/admin/analytics/traffic/geography?${q}`)
        if (!res.ok) throw new Error('Failed to fetch geography data')
        const data = await res.json()
        if (!cancelled) {
          setGeographyData(data)
          setGeoError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setGeoError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setGeoFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd])
  
  // Helper function to calculate bar height percentage
  const calculateBarHeight = (value: number, maxValue: number) => {
    if (maxValue === 0) return 0
    return (value / maxValue) * 100
  }

  return (
    <div className="admin-traffic">
      {/* Header */}
      <div className="admin-traffic-header">
        <div className="admin-traffic-header-left">
          <h1 className="admin-traffic-title">Traffic</h1>
          <div className="admin-traffic-cookie-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            Cookie Banner Enabled
          </div>
        </div>
        <div className="admin-traffic-header-right">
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
          <button className="admin-currency-button">$ USD</button>
        </div>
      </div>

      <AnalyticsDataSourceNote />

      {/* Tabs */}
      <div className="admin-traffic-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`admin-traffic-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Conditional Content Based on Active Tab */}
      {activeTab === 'traffic' && (
        <>
          {trafficError && !trafficData && (
            <div className="p-8 text-center text-red-600">Error: {trafficError}</div>
          )}
          {trafficFetching && !trafficData && !trafficError && (
            <AnalyticsTabSkeleton statCount={4} chartRows={2} />
          )}
          {trafficData && (
            <AnalyticsRefreshWrap refreshing={trafficFetching}>
              {trafficError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {trafficError}
                </p>
              ) : null}
            <>
              {/* Stats Cards */}
              <div className="admin-traffic-stats-grid">
                <div className="admin-traffic-stat-card">
                  <div className="admin-traffic-stat-label">VISITS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(trafficData.stats.visits.value)}</div>
                  <div className={`admin-traffic-stat-change ${trafficData.stats.visits.change.isPositive ? 'positive' : 'negative'}`}>
                    {trafficData.stats.visits.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-traffic-stat-card">
                  <div className="admin-traffic-stat-label">BOUNCE RATE</div>
                  <div className="admin-traffic-stat-value">{trafficData.stats.bounce_rate.value.toFixed(2)}%</div>
                  <div className={`admin-traffic-stat-change ${trafficData.stats.bounce_rate.change.isPositive ? 'positive' : 'negative'}`}>
                    {trafficData.stats.bounce_rate.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-traffic-stat-card">
                  <div className="admin-traffic-stat-label">UNIQUE VISITORS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(trafficData.stats.unique_visitors.value)}</div>
                  <div className={`admin-traffic-stat-change ${trafficData.stats.unique_visitors.change.isPositive ? 'positive' : 'negative'}`}>
                    {trafficData.stats.unique_visitors.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-traffic-stat-card">
                  <div className="admin-traffic-stat-label">PAGEVIEWS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(trafficData.stats.pageviews.value)}</div>
                  <div className={`admin-traffic-stat-change ${trafficData.stats.pageviews.change.isPositive ? 'positive' : 'negative'}`}>
                    {trafficData.stats.pageviews.change.display} mo/mo
                  </div>
                </div>
              </div>

              {/* Visits Line Chart */}
              <div className="admin-traffic-chart-section">
                <div className="admin-traffic-chart-header">
                  <div>
                    <h3 className="admin-traffic-chart-title">Visits</h3>
                    <div className="admin-traffic-chart-meta">
                      {new Date(trafficData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(trafficData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(trafficData.stats.visits.value)} Total <span className="admin-traffic-chart-change">{trafficData.stats.visits.change.display} mo/mo</span>
                    </div>
                  </div>
                  <AnalyticsChartTimeControls
                    chartTimeMode={chartTimeMode}
                    onChartTimeModeChange={setChartTimeMode}
                    customStart={customStart}
                    customEnd={customEnd}
                    onCustomStartChange={setCustomStart}
                    onCustomEndChange={setCustomEnd}
                    customSeriesBucket={customSeriesBucket}
                    onCustomSeriesBucketChange={setCustomSeriesBucket}
                    selectClassName="admin-traffic-chart-select"
                  />
                </div>

                {(() => {
                  const timeSeries = trafficData.timeSeries || []
                  const maxVisits = Math.max(...timeSeries.map((d: any) => d.visits), 1)
                  const yAxisValues = [
                    Math.ceil(maxVisits * 0.8),
                    Math.ceil(maxVisits * 0.6),
                    Math.ceil(maxVisits * 0.4),
                    Math.ceil(maxVisits * 0.2),
                    0
                  ]
                  const pathData = generateLinePath(timeSeries, maxVisits)
                  const xAxisLabels = generateXAxisLabels(
                    new Date(trafficData.dateRange.start),
                    new Date(trafficData.dateRange.end),
                    apiGranularity as 'daily' | 'weekly' | 'monthly'
                  )
                  
                  return (
                    <div className="admin-traffic-line-chart">
                      <div className="admin-traffic-line-chart-y-axis">
                        {yAxisValues.map((val, i) => (
                          <span key={i}>{formatNumber(val)}</span>
                        ))}
                      </div>
                      <AnalyticsChartXScroll
                        seriesLength={timeSeries.length}
                        labelCount={xAxisLabels.length}
                        innerClassName="admin-traffic-line-chart-content"
                      >
                        <svg viewBox="0 0 1200 300" className="admin-traffic-line-svg">
                          {/* Grid lines */}
                          <line x1="0" y1="60" x2="1200" y2="60" stroke="#f3f4f6" strokeWidth="1"/>
                          <line x1="0" y1="120" x2="1200" y2="120" stroke="#f3f4f6" strokeWidth="1"/>
                          <line x1="0" y1="180" x2="1200" y2="180" stroke="#f3f4f6" strokeWidth="1"/>
                          <line x1="0" y1="240" x2="1200" y2="240" stroke="#f3f4f6" strokeWidth="1"/>
                          
                          {/* Line path */}
                          {pathData && (
                            <path
                              d={pathData}
                              fill="none"
                              stroke="#1f2937"
                              strokeWidth="2"
                            />
                          )}
                          
                          {/* Data points */}
                          {timeSeries.map((item: any, index: number) => {
                            const x = (index / Math.max(timeSeries.length - 1, 1)) * 1200
                            const y = 300 - (item.visits / maxVisits) * (300 - 40) - 20
                            return (
                              <circle
                                key={index}
                                cx={x}
                                cy={y}
                                r="4"
                                fill="white"
                                stroke="#1f2937"
                                strokeWidth="2"
                              />
                            )
                          })}
                        </svg>
                        
                        {/* X-axis labels */}
                        <div className="admin-traffic-line-chart-x-axis">
                          {xAxisLabels.map((label, i) => (
                            <span key={i} dangerouslySetInnerHTML={{ __html: label.label.replace('\n', '<br/>') }} />
                          ))}
                        </div>
                        <div className="admin-traffic-line-chart-label">VISITS</div>
                      </AnalyticsChartXScroll>
                    </div>
                  )
                })()}
      </div>

              {/* Bottom Grid */}
              <div className="admin-traffic-bottom-grid">
                {/* Top Sources by Visits */}
                <div className="admin-traffic-card">
                  <div className="admin-traffic-card-header">
                    <h3 className="admin-traffic-card-title">Top Sources by Visits</h3>
                    <button className="admin-traffic-view-link" onClick={() => setActiveTab('traffic-sources')}>VIEW SOURCES</button>
                  </div>
                  {(() => {
                    const topSources = trafficData.topSources || []
                    const maxVisits = Math.max(...topSources.map((s: any) => s.count), 1)
                    const yAxisMax = Math.ceil(maxVisits / 1000) * 1000
                    return (
                      <div className="admin-traffic-bar-chart">
                        <div className="admin-traffic-bar-chart-y-axis">
                          <span>{formatNumber(yAxisMax * 0.75)}</span>
                          <span>{formatNumber(yAxisMax * 0.5)}</span>
                          <span>{formatNumber(yAxisMax * 0.25)}</span>
                          <span>0</span>
                        </div>
                        <div className="admin-traffic-bar-chart-bars">
                          {topSources.slice(0, 5).map((source: any, i: number) => {
                            const height = calculateBarHeight(source.count, maxVisits)
                            return (
                              <div key={i} className="admin-traffic-bar-group">
                                <div className="admin-traffic-bar-track">
                                  <div 
                                    className="admin-traffic-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-traffic-bar-label">{source.source}</div>
                                <div className="admin-traffic-bar-value">{formatNumber(source.count)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-traffic-bar-chart-x-label">TOP SOURCES</div>
                      </div>
                    )
                  })()}
                </div>

                {/* Top Devices by Visits */}
                <div className="admin-traffic-card">
                  <div className="admin-traffic-card-header">
                    <h3 className="admin-traffic-card-title">Top Devices by Visits</h3>
                  </div>
                  {(() => {
                    const topDevices = trafficData.topDevices || []
                    const total = topDevices.reduce((sum: number, d: any) => sum + d.count, 0)
                    if (total === 0) {
                      return (
                        <div className="admin-traffic-donut-section">
                          <p className="text-sm text-gray-500">No device data for this period.</p>
                        </div>
                      )
                    }
                    const deviceColors: Record<string, string> = {
                      'mobile': '#3b82f6',
                      'desktop': '#f97316',
                      'tablet': '#14b8a6',
                      'unknown': '#ec4899'
                    }
                    const deviceOrder = ['mobile', 'desktop', 'tablet', 'unknown']
                    let offset = 0
                    const circumference = 2 * Math.PI * 80
                    
                    return (
                      <div className="admin-traffic-donut-section">
                        <div className="admin-traffic-donut-chart">
                          <svg viewBox="0 0 200 200" className="admin-donut-svg">
                            {deviceOrder.map((deviceType, i) => {
                              const device = topDevices.find((d: any) => d.device.toLowerCase() === deviceType)
                              if (!device) return null
                              const percentage = (device.count / total) * 100
                              const dashArray = (percentage / 100) * circumference
                              const currentOffset = offset
                              offset -= dashArray
                              return (
                                <circle
                                  key={i}
                                  cx="100"
                                  cy="100"
                                  r="80"
                                  fill="none"
                                  stroke={deviceColors[deviceType] || '#ec4899'}
                                  strokeWidth="40"
                                  strokeDasharray={`${dashArray} ${circumference}`}
                                  strokeDashoffset={currentOffset}
                                  transform="rotate(-90 100 100)"
                                />
                              )
                            })}
                            <text x="100" y="95" textAnchor="middle" fontSize="32" fontWeight="700" fill="#1f2937">{formatNumber(total)}</text>
                            <text x="100" y="115" textAnchor="middle" fontSize="14" fill="#6b7280">Total</text>
                          </svg>
                        </div>
                        <div className="admin-traffic-donut-legend">
                          {topDevices.map((device: any, i: number) => (
                            <div key={i} className="admin-traffic-legend-item">
                              <div className="admin-traffic-legend-dot" style={{ background: deviceColors[device.device.toLowerCase()] || '#ec4899' }}></div>
                              <span>{device.device.charAt(0).toUpperCase() + device.device.slice(1)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* Top Browsers by Visits */}
                <div className="admin-traffic-card">
                  <div className="admin-traffic-card-header">
                    <h3 className="admin-traffic-card-title">Top Browsers by Visits</h3>
                  </div>
                  {(() => {
                    const topBrowsers = trafficData.topBrowsers || []
                    const maxVisits = Math.max(...topBrowsers.map((b: any) => b.count), 1)
                    const yAxisMax = Math.ceil(maxVisits / 1000) * 1000
                    return (
                      <div className="admin-traffic-bar-chart">
                        <div className="admin-traffic-bar-chart-y-axis">
                          <span>{formatNumber(yAxisMax * 0.75)}</span>
                          <span>{formatNumber(yAxisMax * 0.5)}</span>
                          <span>{formatNumber(yAxisMax * 0.25)}</span>
                          <span>0</span>
                        </div>
                        <div className="admin-traffic-bar-chart-bars">
                          {topBrowsers.slice(0, 5).map((browser: any, i: number) => {
                            const height = calculateBarHeight(browser.count, maxVisits)
                            const label = browser.browser.length > 12 ? browser.browser.substring(0, 12) + '...' : browser.browser
                            return (
                              <div key={i} className="admin-traffic-bar-group">
                                <div className="admin-traffic-bar-track">
                                  <div 
                                    className="admin-traffic-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-traffic-bar-label">{label}</div>
                                <div className="admin-traffic-bar-value">{formatNumber(browser.count)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-traffic-bar-chart-x-label">TOP BROWSERS</div>
                      </div>
                    )
                  })()}
                </div>

                {/* Top Operating Systems by Visits */}
                <div className="admin-traffic-card">
                  <div className="admin-traffic-card-header">
                    <h3 className="admin-traffic-card-title">Top Operating Systems by Visits</h3>
                  </div>
                  {(() => {
                    const topOS = trafficData.topOS || []
                    const maxVisits = Math.max(...topOS.map((os: any) => os.count), 1)
                    const yAxisMax = Math.ceil(maxVisits / 1000) * 1000
                    return (
                      <div className="admin-traffic-bar-chart">
                        <div className="admin-traffic-bar-chart-y-axis">
                          <span>{formatNumber(yAxisMax * 0.8)}</span>
                          <span>{formatNumber(yAxisMax * 0.6)}</span>
                          <span>{formatNumber(yAxisMax * 0.4)}</span>
                          <span>{formatNumber(yAxisMax * 0.2)}</span>
                          <span>0</span>
                        </div>
                        <div className="admin-traffic-bar-chart-bars">
                          {topOS.slice(0, 5).map((os: any, i: number) => {
                            const height = calculateBarHeight(os.count, maxVisits)
                            return (
                              <div key={i} className="admin-traffic-bar-group">
                                <div className="admin-traffic-bar-track">
                                  <div 
                                    className="admin-traffic-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-traffic-bar-label">{os.os}</div>
                                <div className="admin-traffic-bar-value">{formatNumber(os.count)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-traffic-bar-chart-x-label">TOP OPERATING SYSTEMS</div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}

      {/* Traffic Sources Tab Content */}
      {activeTab === 'traffic-sources' && (
        <>
          {sourcesError && !sourcesData && (
            <div className="p-8 text-center text-red-600">Error: {sourcesError}</div>
          )}
          {sourcesFetching && !sourcesData && !sourcesError && (
            <AnalyticsTabSkeleton statCount={6} chartRows={2} />
          )}
          {sourcesData && (
            <AnalyticsRefreshWrap refreshing={sourcesFetching}>
              {sourcesError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {sourcesError}
                </p>
              ) : null}
            <>
              {/* Stats Cards for Traffic Sources */}
              <div className="admin-traffic-sources-stats">
                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">VISITS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(sourcesData.stats.visits)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">REVENUE</div>
                  <div className="admin-traffic-stat-value">{formatCurrency(sourcesData.stats.revenue)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">CHECKOUTS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(sourcesData.stats.checkouts)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">CONV. RATE</div>
                  <div className="admin-traffic-stat-value">{sourcesData.stats.conversion_rate.toFixed(2)}%</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">AOV</div>
                  <div className="admin-traffic-stat-value">{formatCurrency(sourcesData.stats.aov)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">RPV</div>
                  <div className="admin-traffic-stat-value">{formatCurrency(sourcesData.stats.rpv)}</div>
                </div>
              </div>

              {/* Multi-Line Chart */}
              <div className="admin-traffic-chart-section">
                <div className="admin-traffic-chart-header">
                  <div>
                    <h3 className="admin-traffic-chart-title">Visits</h3>
                    <div className="admin-traffic-chart-meta">
                      {new Date(sourcesData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(sourcesData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(sourcesData.stats.visits)} Total
                    </div>
                  </div>
                  <div className="admin-traffic-sources-chart-controls">
                    <select
                      className="admin-traffic-chart-select"
                      value={trafficSourceFilter}
                      onChange={(e) => setTrafficSourceFilter(e.target.value as TrafficSourceFilter)}
                    >
                      <option value="all">All Sources</option>
                      <option value="direct">Direct</option>
                      <option value="social">Social</option>
                      <option value="search">Search</option>
                      <option value="email">Email</option>
                      <option value="referral">Referral</option>
                    </select>
                    <AnalyticsChartTimeControls
                      chartTimeMode={chartTimeMode}
                      onChartTimeModeChange={setChartTimeMode}
                      customStart={customStart}
                      customEnd={customEnd}
                      onCustomStartChange={setCustomStart}
                      onCustomEndChange={setCustomEnd}
                      customSeriesBucket={customSeriesBucket}
                      onCustomSeriesBucketChange={setCustomSeriesBucket}
                      selectClassName="admin-traffic-chart-select"
                    />
                  </div>
                </div>

                {(() => {
                  const ts = sourcesData.timeSeries || {}
                  const lineDefs = [
                    { key: 'all' as const, color: '#1f2937', label: 'All Sources' },
                    { key: 'direct' as const, color: '#3b82f6', label: 'Direct' },
                    { key: 'social' as const, color: '#f97316', label: 'Social' },
                    { key: 'search' as const, color: '#14b8a6', label: 'Search' },
                    { key: 'email' as const, color: '#ec4899', label: 'Email' },
                    { key: 'referral' as const, color: '#ef4444', label: 'Referral' },
                  ]
                  const visibleLineDefs =
                    trafficSourceFilter === 'all'
                      ? lineDefs
                      : lineDefs.filter((d) => d.key === trafficSourceFilter)
                  const allPoints = visibleLineDefs.flatMap((d) => ts[d.key] || [])
                  const maxVal = Math.max(1, ...allPoints.map((p: { visits: number }) => p.visits))
                  const yTicks = [
                    Math.ceil(maxVal * 0.8),
                    Math.ceil(maxVal * 0.6),
                    Math.ceil(maxVal * 0.4),
                    Math.ceil(maxVal * 0.2),
                    0,
                  ]
                  const xAxisLabels = generateXAxisLabels(
                    new Date(sourcesData.dateRange.start),
                    new Date(sourcesData.dateRange.end),
                    apiGranularity as 'daily' | 'weekly' | 'monthly'
                  )
                  const sourcesSeriesLen = Math.max(
                    xAxisLabels.length,
                    ...visibleLineDefs.map((def) => (ts[def.key] || []).length)
                  )
                  return (
                    <>
                      <div className="admin-traffic-multiline-chart">
                        <div className="admin-traffic-line-chart-y-axis">
                          {yTicks.map((v, i) => (
                            <span key={i}>{formatNumber(v)}</span>
                          ))}
                        </div>
                        <AnalyticsChartXScroll
                          seriesLength={sourcesSeriesLen}
                          labelCount={xAxisLabels.length}
                          innerClassName="admin-traffic-line-chart-content"
                        >
                          <svg viewBox="0 0 1200 300" className="admin-traffic-line-svg">
                            <line x1="0" y1="60" x2="1200" y2="60" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="120" x2="1200" y2="120" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="180" x2="1200" y2="180" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="240" x2="1200" y2="240" stroke="#f3f4f6" strokeWidth="1" />
                            {visibleLineDefs.map((def) => {
                              const series = (ts[def.key] || []) as Array<{ date: string; visits: number }>
                              const path = generateLinePath(series, maxVal)
                              if (!path) return null
                              return (
                                <path key={def.key} d={path} fill="none" stroke={def.color} strokeWidth="2" />
                              )
                            })}
                          </svg>
                          <div className="admin-traffic-line-chart-x-axis">
                            {xAxisLabels.map((label, i) => (
                              <span key={i} dangerouslySetInnerHTML={{ __html: label.label.replace('\n', '<br/>') }} />
                            ))}
                          </div>
                          <div className="admin-traffic-line-chart-label">VISITS</div>
                        </AnalyticsChartXScroll>
                      </div>

                      <div className="admin-traffic-sources-legend">
                        {visibleLineDefs.map((def) => (
                          <div key={def.key} className="admin-traffic-legend-item">
                            <div className="admin-traffic-legend-circle" style={{ background: def.color }} />
                            <span>{def.label}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )
                })()}
              </div>

              {/* Sources Table */}
              <div className="admin-traffic-sources-table-section">
                <div className="admin-traffic-sources-table">
                  <table>
                    <thead>
                      <tr>
                        <th className="text-left">
                          Source
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </th>
                        <th className="text-right">
                          Visits
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </th>
                        <th className="text-right">Revenue</th>
                        <th className="text-right">Checkouts</th>
                        <th className="text-right">Conv. Rate</th>
                        <th className="text-right">AOV</th>
                        <th className="text-right">RPV</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(sourcesData.sourcesTable || [])
                        .filter((row: any) =>
                          trafficSourceFilter === 'all'
                            ? true
                            : row.source.toLowerCase() === trafficSourceFilter
                        )
                        .map((row: any) => (
                        <tr key={row.source}>
                          <td className="admin-traffic-sources-name">
                            <button type="button" className="admin-traffic-sources-expand" aria-hidden>
                              ▶
                            </button>
                            {row.source}
                          </td>
                          <td className="text-right">
                            <div>
                              {formatNumber(row.visits)}{' '}
                              <span className="admin-traffic-percentage">({row.visits_percentage.toFixed(1)}%)</span>
                            </div>
                          </td>
                          <td className="text-right">
                            <div>
                              {formatCurrency(row.revenue)}{' '}
                              <span className="admin-traffic-percentage">({row.revenue_percentage.toFixed(1)}%)</span>
                            </div>
                          </td>
                          <td className="text-right">
                            <div>
                              {formatNumber(row.checkouts)}{' '}
                              <span className="admin-traffic-percentage">({row.checkouts_percentage.toFixed(1)}%)</span>
                            </div>
                          </td>
                          <td className="text-right">{row.conversion_rate.toFixed(1)}%</td>
                          <td className="text-right">{formatCurrency(row.aov)}</td>
                          <td className="text-right">{formatCurrency(row.rpv)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}

      {/* Search Keywords Tab Content */}
      {activeTab === 'search-keywords' && (
        <>
          {keywordsError && !keywordsData && (
            <div className="p-8 text-center text-red-600">Error: {keywordsError}</div>
          )}
          {keywordsFetching && !keywordsData && !keywordsError && (
            <AnalyticsTabSkeleton statCount={4} chartRows={2} />
          )}
          {keywordsData && (
            <AnalyticsRefreshWrap refreshing={keywordsFetching}>
              {keywordsError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {keywordsError}
                </p>
              ) : null}
            <>
              {/* Stats Cards for Search Keywords (derived from sessions / estimates in API) */}
              <div className="admin-traffic-sources-stats">
                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">CLICKS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(keywordsData.stats.clicks)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">IMPRESSIONS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(keywordsData.stats.impressions)}</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">CLICK RATE</div>
                  <div className="admin-traffic-stat-value">{keywordsData.stats.click_rate.toFixed(2)}%</div>
                </div>

                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">AVG. POSITION</div>
                  <div className="admin-traffic-stat-value">{keywordsData.stats.avg_position.toFixed(1)}</div>
                </div>
              </div>

              {/* Search Keywords chart — top keywords from API (daily series) */}
              <div className="admin-traffic-chart-section">
                <div className="admin-traffic-chart-header">
                  <div>
                    <h3 className="admin-traffic-chart-title">
                      Clicks (Keywords)
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline-block', marginLeft: '0.5rem', verticalAlign: 'middle' }}>
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4M12 8h.01" />
                      </svg>
                    </h3>
                    <div className="admin-traffic-chart-meta">
                      {new Date(keywordsData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(keywordsData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(keywordsData.stats.clicks)} Total
                    </div>
                  </div>
                </div>

                {(() => {
                  const kwTop = (keywordsData.keywordsTable || []).slice(0, 4)
                  const colors = ['#3b82f6', '#f97316', '#14b8a6', '#ec4899']
                  const ts = keywordsData.timeSeries || {}
                  const seriesList = kwTop.map((k: { keyword: string }, i: number) => ({
                    keyword: k.keyword,
                    color: colors[i % colors.length],
                    points: (ts[k.keyword] || []).map((p: { date: string; clicks: number }) => ({
                      date: p.date,
                      visits: p.clicks,
                    })),
                  }))
                  const maxVal = Math.max(
                    1,
                    ...seriesList.flatMap((s: { points: Array<{ visits: number }> }) =>
                      s.points.map((p: { visits: number }) => p.visits)
                    )
                  )
                  const yTicks = [Math.ceil(maxVal * 0.8), Math.ceil(maxVal * 0.6), Math.ceil(maxVal * 0.4), Math.ceil(maxVal * 0.2), 0]
                  const xAxisLabels = generateXAxisLabels(
                    new Date(keywordsData.dateRange.start),
                    new Date(keywordsData.dateRange.end),
                    'daily'
                  )
                  const kwSeriesLen = Math.max(
                    xAxisLabels.length,
                    ...seriesList.map((s: { points: unknown[] }) => s.points.length)
                  )
                  return (
                    <>
                      <div className="admin-traffic-multiline-chart">
                        <div className="admin-traffic-line-chart-y-axis">
                          {yTicks.map((v, i) => (
                            <span key={i}>{formatNumber(v)}</span>
                          ))}
                        </div>
                        <AnalyticsChartXScroll
                          seriesLength={kwSeriesLen}
                          labelCount={xAxisLabels.length}
                          innerClassName="admin-traffic-line-chart-content"
                        >
                          <svg viewBox="0 0 1200 300" className="admin-traffic-line-svg">
                            <line x1="0" y1="60" x2="1200" y2="60" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="120" x2="1200" y2="120" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="180" x2="1200" y2="180" stroke="#f3f4f6" strokeWidth="1" />
                            <line x1="0" y1="240" x2="1200" y2="240" stroke="#f3f4f6" strokeWidth="1" />
                            {seriesList.map((s: { keyword: string; color: string; points: Array<{ date: string; visits: number }> }) => {
                              const path = generateLinePath(s.points, maxVal)
                              if (!path) return null
                              return <path key={s.keyword} d={path} fill="none" stroke={s.color} strokeWidth="2" />
                            })}
                          </svg>
                          <div className="admin-traffic-line-chart-x-axis">
                            {xAxisLabels.map((label, i) => (
                              <span key={i} dangerouslySetInnerHTML={{ __html: label.label.replace('\n', '<br/>') }} />
                            ))}
                          </div>
                          <div className="admin-traffic-line-chart-label">CLICKS</div>
                        </AnalyticsChartXScroll>
                      </div>
                      <div className="admin-traffic-sources-legend">
                        {seriesList.map((s: { keyword: string; color: string }) => (
                          <div key={s.keyword} className="admin-traffic-legend-item">
                            <div className="admin-traffic-legend-circle" style={{ background: s.color }} />
                            <span>{s.keyword}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )
                })()}
              </div>

              {/* Keywords Table */}
              <div className="admin-traffic-sources-table-section">
                <div className="admin-search-keywords-header">
                  <h3 className="admin-search-keywords-title">Keywords</h3>
                  <div className="admin-search-keywords-tabs">
                    <button type="button" className="admin-search-keywords-tab active">
                      By Page
                    </button>
                    <button type="button" className="admin-search-keywords-tab" disabled>
                      By Domain
                    </button>
                  </div>
                </div>

                <div className="admin-traffic-sources-table">
                  <table>
                    <thead>
                      <tr>
                        <th className="text-left">Search Keyword</th>
                        <th className="text-left">Page</th>
                        <th className="text-right">
                          Clicks
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </th>
                        <th className="text-right">Impressions</th>
                        <th className="text-right">Click Rate</th>
                        <th className="text-right">Avg. Position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(keywordsData.keywordsTable || []).map((row: any, i: number) => {
                        const pct =
                          keywordsData.stats.clicks > 0 ? (row.clicks / keywordsData.stats.clicks) * 100 : 0
                        return (
                          <tr key={`${row.keyword}-${row.page}-${i}`}>
                            <td>{row.keyword}</td>
                            <td className="admin-keyword-page">{row.page}</td>
                            <td className="text-right">
                              <div>
                                {formatNumber(row.clicks)} <span className="admin-traffic-percentage">({pct.toFixed(1)}%)</span>
                              </div>
                            </td>
                            <td className="text-right">{formatNumber(row.impressions)}</td>
                            <td className="text-right">{row.click_rate.toFixed(2)}%</td>
                            <td className="text-right">{row.avg_position.toFixed(3)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}

      {/* Geography Tab Content */}
      {activeTab === 'geography' && (
        <>
          {geoError && !geographyData && (
            <div className="p-8 text-center text-red-600">Error: {geoError}</div>
          )}
          {geoFetching && !geographyData && !geoError && (
            <AnalyticsTabSkeleton statCount={0} chartRows={2} />
          )}
          {geographyData && (
            <AnalyticsRefreshWrap refreshing={geoFetching}>
              {geoError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {geoError}
                </p>
              ) : null}
            <>
              {/* Visits by Country Section */}
              <div className="admin-geography-section">
                <div className="admin-geography-header">
                  <h3 className="admin-geography-title">Visits by Country</h3>
                  <div className="admin-geography-meta">
                    {new Date(geographyData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(geographyData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(geographyData.totalVisits)} Total
                  </div>
                </div>

            <GeographyVisitsMap
              countries={geographyData.countriesTable}
              totalVisits={geographyData.totalVisits}
            />

            {/* Countries Table */}
            <div className="admin-geography-table">
              <table>
                <thead>
                  <tr>
                    <th className="text-left">
                      Location
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </th>
                    <th className="text-right">
                      Visits
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {geographyData.countriesTable.map((country: any, i: number) => (
                    <tr key={i}>
                      <td className="admin-geography-country">
                        <button className="admin-geography-expand">▶</button>
                        <span className="admin-geography-flag">{country.flag}</span>
                        {country.country_name}
                      </td>
                      <td className="text-right">
                        <div>{formatNumber(country.visits)} <span className="admin-traffic-percentage">({country.percentage.toFixed(1)}%)</span></div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
            </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}
    </div>
  )
}
