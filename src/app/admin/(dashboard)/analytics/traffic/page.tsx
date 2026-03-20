'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import { formatNumber, formatCurrency, generateXAxisLabels } from '../../../../../lib/analytics/queries'

type TabId = 'traffic' | 'traffic-sources' | 'search-keywords' | 'geography'

const tabs: { id: TabId; name: string }[] = [
  { id: 'traffic', name: 'Traffic' },
  { id: 'traffic-sources', name: 'Traffic Sources' },
  { id: 'search-keywords', name: 'Search Keywords' },
  { id: 'geography', name: 'Geography' },
]

export default function TrafficAnalytics() {
  const [activeTab, setActiveTab] = useState<TabId>('traffic')
  const [period, setPeriod] = useState('Last 30 Days')
  const [granularity, setGranularity] = useState('daily')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Traffic tab data
  const [trafficData, setTrafficData] = useState<any>(null)
  const [sourcesData, setSourcesData] = useState<any>(null)
  const [keywordsData, setKeywordsData] = useState<any>(null)
  const [geographyData, setGeographyData] = useState<any>(null)
  
  // Fetch traffic data
  useEffect(() => {
    const fetchTrafficData = async () => {
      if (activeTab !== 'traffic') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/traffic?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch traffic data')
        const data = await res.json()
        setTrafficData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchTrafficData()
  }, [activeTab, period, granularity])
  
  // Fetch sources data
  useEffect(() => {
    const fetchSourcesData = async () => {
      if (activeTab !== 'traffic-sources') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/traffic/sources?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch sources data')
        const data = await res.json()
        setSourcesData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchSourcesData()
  }, [activeTab, period, granularity])
  
  // Fetch keywords data
  useEffect(() => {
    const fetchKeywordsData = async () => {
      if (activeTab !== 'search-keywords') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/traffic/keywords?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch keywords data')
        const data = await res.json()
        setKeywordsData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchKeywordsData()
  }, [activeTab, period, granularity])
  
  // Fetch geography data
  useEffect(() => {
    const fetchGeographyData = async () => {
      if (activeTab !== 'geography') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/traffic/geography?period=${encodeURIComponent(period)}`)
        if (!res.ok) throw new Error('Failed to fetch geography data')
        const data = await res.json()
        setGeographyData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchGeographyData()
  }, [activeTab, period])
  
  // Helper function to generate line chart path from time series data
  const generateLinePath = (data: Array<{ date: string; visits: number }>, maxValue: number, width: number = 1200, height: number = 300) => {
    if (!data || data.length === 0) return ''
    const points = data.map((item, index) => {
      const x = (index / (data.length - 1)) * width
      const y = height - (item.visits / maxValue) * (height - 40) - 20
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
    })
    return points.join(' ')
  }
  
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
          {loading && <div className="p-8 text-center">Loading...</div>}
          {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
          {!loading && !error && trafficData && (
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
                  <select 
                    className="admin-traffic-chart-select"
                    value={granularity}
                    onChange={(e) => setGranularity(e.target.value)}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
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
                    granularity as 'daily' | 'weekly' | 'monthly'
                  )
                  
                  return (
                    <div className="admin-traffic-line-chart">
                      <div className="admin-traffic-line-chart-y-axis">
                        {yAxisValues.map((val, i) => (
                          <span key={i}>{formatNumber(val)}</span>
                        ))}
                      </div>
                      <div className="admin-traffic-line-chart-content">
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
                      </div>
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
                                <div className="admin-traffic-bar-wrapper">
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
                                <div className="admin-traffic-bar-wrapper">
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
                                <div className="admin-traffic-bar-wrapper">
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
          )}
        </>
      )}

      {/* Traffic Sources Tab Content */}
      {activeTab === 'traffic-sources' && (
        <>
          {loading && <div className="p-8 text-center">Loading...</div>}
          {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
          {!loading && !error && sourcesData && (
            <>
              {/* Stats Cards for Traffic Sources */}
              <div className="admin-traffic-sources-stats">
                <div className="admin-traffic-stat-card-compact">
                  <div className="admin-traffic-stat-label">VISITS</div>
                  <div className="admin-traffic-stat-value">{formatNumber(sourcesData.stats.visits)}</div>
                </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">REVENUE</div>
              <div className="admin-traffic-stat-value">$9.1K</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">CHECKOUTS</div>
              <div className="admin-traffic-stat-value">7</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">CONV. RATE</div>
              <div className="admin-traffic-stat-value">0.09%</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">AOV</div>
              <div className="admin-traffic-stat-value">$1.3K</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">RPV</div>
              <div className="admin-traffic-stat-value">$1.1</div>
            </div>
          </div>

          {/* Multi-Line Chart */}
          <div className="admin-traffic-chart-section">
            <div className="admin-traffic-chart-header">
              <div>
                <h3 className="admin-traffic-chart-title">Visits</h3>
                <div className="admin-traffic-chart-meta">
                  Oct 5 - Nov 3, 2025 • 8,123 Total
                </div>
              </div>
              <select className="admin-traffic-chart-select">
                <option>Daily</option>
                <option>Weekly</option>
                <option>Monthly</option>
              </select>
            </div>

            <div className="admin-traffic-multiline-chart">
              <div className="admin-traffic-line-chart-y-axis">
                <span>800</span>
                <span>600</span>
                <span>400</span>
                <span>200</span>
                <span>0</span>
              </div>
              <div className="admin-traffic-line-chart-content">
                <svg viewBox="0 0 1200 300" className="admin-traffic-line-svg">
                  {/* Grid lines */}
                  <line x1="0" y1="60" x2="1200" y2="60" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="120" x2="1200" y2="120" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="180" x2="1200" y2="180" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="240" x2="1200" y2="240" stroke="#f3f4f6" strokeWidth="1"/>
                  
                  {/* All Sources - Black */}
                  <path
                    d="M 20 240 L 60 180 L 100 200 L 140 180 L 180 210 L 220 250 L 260 270 L 300 230 L 340 180 L 380 150 L 420 180 L 460 210 L 500 180 L 540 120 L 580 90 L 620 80 L 660 100 L 700 230 L 740 240 L 780 240 L 820 40 L 860 30 L 900 50 L 940 100 L 980 120 L 1020 90 L 1060 140 L 1100 160 L 1140 190 L 1180 220"
                    fill="none"
                    stroke="#1f2937"
                    strokeWidth="2"
                  />
                  
                  {/* Direct - Blue */}
                  <path
                    d="M 20 260 L 60 210 L 100 230 L 140 240 L 180 220 L 220 260 L 260 270 L 300 250 L 340 220 L 380 200 L 420 220 L 460 240 L 500 230 L 540 180 L 580 130 L 620 130 L 660 140 L 700 240 L 740 250 L 780 250 L 820 90 L 860 80 L 900 100 L 940 160 L 980 170 L 1020 140 L 1060 180 L 1100 200 L 1140 220 L 1180 250"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                  
                  {/* Social - Orange */}
                  <path
                    d="M 20 280 L 60 280 L 100 270 L 140 280 L 180 280 L 220 280 L 260 270 L 300 260 L 340 230 L 380 170 L 420 200 L 460 240 L 500 210 L 540 160 L 580 140 L 620 140 L 660 240 L 700 280 L 740 280 L 780 280 L 820 170 L 860 140 L 900 190 L 940 240 L 980 270 L 1020 280 L 1060 280 L 1100 280 L 1140 280 L 1180 280"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                  />
                  
                  {/* Search - Teal */}
                  <path
                    d="M 20 285 L 60 285 L 100 285 L 140 285 L 180 285 L 220 285 L 260 285 L 300 285 L 340 280 L 380 285 L 420 285 L 460 285 L 500 285 L 540 285 L 580 285 L 620 285 L 660 285 L 700 285 L 740 285 L 780 285 L 820 285 L 860 280 L 900 285 L 940 285 L 980 285 L 1020 285 L 1060 285 L 1100 285 L 1140 285 L 1180 285"
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth="2"
                  />
                </svg>
                
                {/* X-axis labels */}
                <div className="admin-traffic-line-chart-x-axis">
                  <span>5<br/>Oct</span>
                  <span>6</span>
                  <span>7</span>
                  <span>8</span>
                  <span>9</span>
                  <span>10</span>
                  <span>11</span>
                  <span>12</span>
                  <span>13</span>
                  <span>14</span>
                  <span>15</span>
                  <span>16</span>
                  <span>17</span>
                  <span>18</span>
                  <span>19</span>
                  <span>20</span>
                  <span>21</span>
                  <span>22</span>
                  <span>23</span>
                  <span>24</span>
                  <span>25</span>
                  <span>26</span>
                  <span>27</span>
                  <span>28</span>
                  <span>29</span>
                  <span>30</span>
                  <span>31</span>
                  <span>1<br/>Nov</span>
                  <span>2</span>
                  <span>3</span>
                </div>
                <div className="admin-traffic-line-chart-label">VISITS</div>
              </div>
            </div>

            {/* Chart Legend */}
            <div className="admin-traffic-sources-legend">
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#1f2937' }}></div>
                <span>All Sources</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#3b82f6' }}></div>
                <span>Direct</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#f97316' }}></div>
                <span>Social</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#14b8a6' }}></div>
                <span>Search</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#ec4899' }}></div>
                <span>Email</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#ef4444' }}></div>
                <span>Referral</span>
              </div>
            </div>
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
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </th>
                    <th className="text-right">
                      Visits
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6"/>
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
                  <tr>
                    <td className="admin-traffic-sources-name">
                      <button className="admin-traffic-sources-expand">▶</button>
                      Direct
                    </td>
                    <td className="text-right">
                      <div>5,656 <span className="admin-traffic-percentage">(69.6%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>$9,075.00 <span className="admin-traffic-percentage">(100.0%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>7 <span className="admin-traffic-percentage">(100.0%)</span></div>
                    </td>
                    <td className="text-right">0.1%</td>
                    <td className="text-right">$1,296.43</td>
                    <td className="text-right">$1.60</td>
                  </tr>
                  <tr>
                    <td className="admin-traffic-sources-name">
                      <button className="admin-traffic-sources-expand">▶</button>
                      Social
                    </td>
                    <td className="text-right">
                      <div>1,915 <span className="admin-traffic-percentage">(23.6%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>$0.00 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>0 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">0.0%</td>
                    <td className="text-right">$0.00</td>
                    <td className="text-right">$0.00</td>
                  </tr>
                  <tr>
                    <td className="admin-traffic-sources-name">
                      <button className="admin-traffic-sources-expand">▶</button>
                      Search
                    </td>
                    <td className="text-right">
                      <div>541 <span className="admin-traffic-percentage">(6.66%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>$0.00 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>0 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">0.0%</td>
                    <td className="text-right">$0.00</td>
                    <td className="text-right">$0.00</td>
                  </tr>
                  <tr>
                    <td className="admin-traffic-sources-name">
                      <button className="admin-traffic-sources-expand">▶</button>
                      Referral
                    </td>
                    <td className="text-right">
                      <div>9 <span className="admin-traffic-percentage">(0.11%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>$0.00 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>0 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">0.0%</td>
                    <td className="text-right">$0.00</td>
                    <td className="text-right">$0.00</td>
                  </tr>
                  <tr>
                    <td className="admin-traffic-sources-name">
                      <button className="admin-traffic-sources-expand">▶</button>
                      Email
                    </td>
                    <td className="text-right">
                      <div>2 <span className="admin-traffic-percentage">(0.02%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>$0.00 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">
                      <div>0 <span className="admin-traffic-percentage">(0.00%)</span></div>
                    </td>
                    <td className="text-right">0.0%</td>
                    <td className="text-right">$0.00</td>
                    <td className="text-right">$0.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
            </>
          )}
        </>
      )}

      {/* Search Keywords Tab Content */}
      {activeTab === 'search-keywords' && (
        <>
          {loading && <div className="p-8 text-center">Loading...</div>}
          {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
          {!loading && !error && keywordsData && (
            <>
              {/* Stats Cards for Search Keywords */}
              <div className="admin-traffic-sources-stats">
            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">CLICKS</div>
              <div className="admin-traffic-stat-value">380</div>
              <div className="admin-traffic-stat-change positive">+4% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">IMPRESSIONS</div>
              <div className="admin-traffic-stat-value">2K</div>
              <div className="admin-traffic-stat-change negative">-10% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">CLICK RATE</div>
              <div className="admin-traffic-stat-value">19.21%</div>
              <div className="admin-traffic-stat-change positive">+16% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">AVG. POSITION</div>
              <div className="admin-traffic-stat-value">4.3</div>
              <div className="admin-traffic-stat-change negative">-14% mo/mo</div>
            </div>
          </div>

          {/* Search Keywords Multi-Line Chart */}
          <div className="admin-traffic-chart-section">
            <div className="admin-traffic-chart-header">
              <div>
                <h3 className="admin-traffic-chart-title">
                  Clicks (Keywords)
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline-block', marginLeft: '0.5rem', verticalAlign: 'middle' }}>
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01"/>
                  </svg>
                </h3>
                <div className="admin-traffic-chart-meta">
                  Oct 5 - Nov 3, 2025 • 380 Total <span className="admin-traffic-chart-change">+4% mo/mo</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <select className="admin-traffic-chart-select" style={{ marginRight: '1rem' }}>
                  <option>Google</option>
                  <option>Bing</option>
                  <option>Yahoo</option>
                </select>
                <select className="admin-traffic-chart-select">
                  <option>Daily</option>
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
              </div>
            </div>

            <div className="admin-traffic-multiline-chart">
              <div className="admin-traffic-line-chart-y-axis">
                <span>10</span>
                <span>8</span>
                <span>6</span>
                <span>4</span>
                <span>2</span>
                <span>0</span>
              </div>
              <div className="admin-traffic-line-chart-content">
                <svg viewBox="0 0 1200 300" className="admin-traffic-line-svg">
                  {/* Grid lines */}
                  <line x1="0" y1="50" x2="1200" y2="50" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="100" x2="1200" y2="100" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="200" x2="1200" y2="200" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="250" x2="1200" y2="250" stroke="#f3f4f6" strokeWidth="1"/>
                  
                  {/* kader boly - Blue */}
                  <path
                    d="M 20 280 L 60 280 L 100 220 L 140 210 L 180 250 L 220 260 L 260 240 L 300 250 L 340 270 L 380 240 L 420 250 L 460 270 L 500 260 L 540 250 L 580 220 L 620 230 L 660 240 L 700 270 L 740 270 L 780 250 L 820 280 L 860 280 L 900 280 L 940 210 L 980 280 L 1020 220 L 1060 80 L 1100 70 L 1140 240 L 1180 280"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                  
                  {/* kader boly art - Orange */}
                  <path
                    d="M 20 220 L 60 140 L 100 240 L 140 260 L 180 210 L 220 280 L 260 230 L 300 200 L 340 240 L 380 190 L 420 280 L 460 280 L 500 180 L 540 280 L 580 140 L 620 280 L 660 280 L 700 190 L 740 230 L 780 220 L 820 280 L 860 270 L 900 280 L 940 240 L 980 280 L 1020 280 L 1060 220 L 1100 250 L 1140 240 L 1180 280"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                  />
                  
                  {/* kader boly prints - Teal */}
                  <path
                    d="M 20 280 L 60 280 L 100 280 L 140 280 L 180 280 L 220 280 L 260 280 L 300 280 L 340 280 L 380 250 L 420 240 L 460 250 L 500 280 L 540 280 L 580 280 L 620 280 L 660 280 L 700 280 L 740 280 L 780 280 L 820 200 L 860 280 L 900 240 L 940 280 L 980 280 L 1020 280 L 1060 280 L 1100 280 L 1140 280 L 1180 280"
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth="2"
                  />
                  
                  {/* kader boly prints for sale - Pink */}
                  <path
                    d="M 20 280 L 60 280 L 100 280 L 140 280 L 180 280 L 220 280 L 260 280 L 300 280 L 340 280 L 380 280 L 420 230 L 460 280 L 500 280 L 540 280 L 580 280 L 620 280 L 660 280 L 700 280 L 740 280 L 780 280 L 820 220 L 860 280 L 900 280 L 940 280 L 980 280 L 1020 280 L 1060 280 L 1100 280 L 1140 280 L 1180 280"
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth="2"
                  />
                </svg>
                
                {/* X-axis labels */}
                <div className="admin-traffic-line-chart-x-axis">
                  <span>5<br/>Oct</span>
                  <span>6</span>
                  <span>7</span>
                  <span>8</span>
                  <span>9</span>
                  <span>10</span>
                  <span>11</span>
                  <span>12</span>
                  <span>13</span>
                  <span>14</span>
                  <span>15</span>
                  <span>16</span>
                  <span>17</span>
                  <span>18</span>
                  <span>19</span>
                  <span>20</span>
                  <span>21</span>
                  <span>22</span>
                  <span>23</span>
                  <span>24</span>
                  <span>25</span>
                  <span>26</span>
                  <span>27</span>
                  <span>28</span>
                  <span>29</span>
                  <span>30</span>
                  <span>31</span>
                  <span>1<br/>Nov</span>
                  <span>2</span>
                  <span>3</span>
                </div>
                <div className="admin-traffic-line-chart-label">CLICKS</div>
              </div>
            </div>

            {/* Chart Legend */}
            <div className="admin-traffic-sources-legend">
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#3b82f6' }}></div>
                <span>kader boly</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#f97316' }}></div>
                <span>kader boly art</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#14b8a6' }}></div>
                <span>kader boly prints</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-circle" style={{ background: '#ec4899' }}></div>
                <span>kader boly prints for sale</span>
              </div>
            </div>
          </div>

          {/* Keywords Table */}
          <div className="admin-traffic-sources-table-section">
            <div className="admin-search-keywords-header">
              <h3 className="admin-search-keywords-title">Keywords</h3>
              <div className="admin-search-keywords-tabs">
                <button className="admin-search-keywords-tab active">By Page</button>
                <button className="admin-search-keywords-tab">By Domain</button>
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
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </th>
                    <th className="text-right">Impressions</th>
                    <th className="text-right">Click Rate</th>
                    <th className="text-right">Avg. Position</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>kader boly</td>
                    <td className="admin-keyword-page">/</td>
                    <td className="text-right">
                      <div>79 <span className="admin-traffic-percentage">(20.8%)</span></div>
                    </td>
                    <td className="text-right">207</td>
                    <td className="text-right">38.16%</td>
                    <td className="text-right">1.024</td>
                  </tr>
                  <tr>
                    <td>kader boly art</td>
                    <td className="admin-keyword-page">/</td>
                    <td className="text-right">
                      <div>63 <span className="admin-traffic-percentage">(16.6%)</span></div>
                    </td>
                    <td className="text-right">185</td>
                    <td className="text-right">34.05%</td>
                    <td className="text-right">1.005</td>
                  </tr>
                  <tr>
                    <td>kader boly art</td>
                    <td className="admin-keyword-page">/shop</td>
                    <td className="text-right">
                      <div>16 <span className="admin-traffic-percentage">(4.21%)</span></div>
                    </td>
                    <td className="text-right">183</td>
                    <td className="text-right">8.7%</td>
                    <td className="text-right">1.153</td>
                  </tr>
                  <tr>
                    <td>kader boly prints</td>
                    <td className="admin-keyword-page">/shop</td>
                    <td className="text-right">
                      <div>7 <span className="admin-traffic-percentage">(1.84%)</span></div>
                    </td>
                    <td className="text-right">36</td>
                    <td className="text-right">19.44%</td>
                    <td className="text-right">1.028</td>
                  </tr>
                  <tr>
                    <td>kader boly art</td>
                    <td className="admin-keyword-page">/shop/prints</td>
                    <td className="text-right">
                      <div>6 <span className="admin-traffic-percentage">(1.58%)</span></div>
                    </td>
                    <td className="text-right">170</td>
                    <td className="text-right">3.53%</td>
                    <td className="text-right">1.153</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
            </>
          )}
        </>
      )}

      {/* Geography Tab Content */}
      {activeTab === 'geography' && (
        <>
          {loading && <div className="p-8 text-center">Loading...</div>}
          {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
          {!loading && !error && geographyData && (
            <>
              {/* Visits by Country Section */}
              <div className="admin-geography-section">
                <div className="admin-geography-header">
                  <h3 className="admin-geography-title">Visits by Country</h3>
                  <div className="admin-geography-meta">
                    {new Date(geographyData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(geographyData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatNumber(geographyData.totalVisits)} Total
                  </div>
                </div>

            {/* World Map */}
            <div className="admin-geography-map">
              <svg viewBox="0 0 800 400" className="admin-world-map">
                {/* Map background */}
                <rect width="800" height="400" fill="#f9fafb"/>
                
                {/* Continents - Light gray for non-highlighted areas */}
                <path d="M 50 80 L 150 60 L 200 100 L 180 140 L 120 150 L 60 120 Z" fill="#e5e7eb"/>
                <path d="M 220 120 L 320 100 L 380 130 L 350 180 L 280 190 L 240 160 Z" fill="#e5e7eb"/>
                <path d="M 400 80 L 550 70 L 700 90 L 720 130 L 650 160 L 500 150 L 420 120 Z" fill="#e5e7eb"/>
                <path d="M 100 200 L 180 190 L 200 240 L 170 280 L 120 270 Z" fill="#e5e7eb"/>
                <path d="M 280 230 L 380 220 L 420 260 L 390 310 L 310 300 Z" fill="#e5e7eb"/>
                <path d="M 550 280 L 620 270 L 650 310 L 600 340 L 540 330 Z" fill="#e5e7eb"/>
                
                {/* United States - Darkest (most visits) */}
                <path d="M 80 140 L 180 130 L 210 150 L 200 180 L 150 190 L 90 180 Z" fill="#1f2937"/>
                
                {/* Europe - Medium dark */}
                <path d="M 350 100 L 420 95 L 450 115 L 440 135 L 380 140 Z" fill="#6b7280"/>
                
                {/* Zoom controls */}
                <g transform="translate(740, 340)">
                  <rect width="40" height="40" fill="white" stroke="#d1d5db" strokeWidth="1" rx="4"/>
                  <line x1="10" y1="20" x2="30" y2="20" stroke="#374151" strokeWidth="2"/>
                  <line x1="20" y1="10" x2="20" y2="30" stroke="#374151" strokeWidth="2"/>
                </g>
                <g transform="translate(740, 385)">
                  <rect width="40" height="40" fill="white" stroke="#d1d5db" strokeWidth="1" rx="4"/>
                  <line x1="10" y1="20" x2="30" y2="20" stroke="#374151" strokeWidth="2"/>
                </g>
              </svg>
              
              {/* Map Legend */}
              <div className="admin-geography-map-legend">
                <span className="admin-geography-legend-min">1</span>
                <div className="admin-geography-legend-gradient"></div>
                <span className="admin-geography-legend-max">5,035</span>
              </div>
            </div>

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
          )}
        </>
      )}
    </div>
  )
}
