'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { formatCurrency, generateXAxisLabels, generateLinePath, toYmdLocal } from '../../../../../lib/analytics/queries'
import {
  buildAdminAnalyticsQueryString,
  buildAdminAnalyticsPeriodQueryString,
  type ChartTimeMode,
} from '../../../../../lib/analytics/admin-analytics-query'
import { AnalyticsChartTimeControls } from '../../../../../components/admin/analytics-chart-time-controls'
import { AnalyticsTabSkeleton, AnalyticsRefreshWrap } from '../../../../../components/admin/analytics-tab-status'
import { AnalyticsDataSourceNote } from '../../../../../components/admin/analytics-data-source-note'
import { AnalyticsChartXScroll } from '../../../../../components/admin/analytics-chart-x-scroll'

const tabs = [
  { id: 'sales', name: 'Sales' },
  { id: 'sales-by-product', name: 'Sales by Product' },
  { id: 'purchase-funnel', name: 'Purchase Funnel' },
  { id: 'abandoned-cart', name: 'Abandoned Cart' },
]

function formatAnalyticsRange(isoStart: string, isoEnd: string) {
  const start = new Date(isoStart)
  const end = new Date(isoEnd)
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

export default function SalesAnalytics() {
  const [activeTab, setActiveTab] = useState('sales')
  const [period, setPeriod] = useState('Last 30 Days')
  const [chartTimeMode, setChartTimeMode] = useState<ChartTimeMode>('daily')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [customSeriesBucket, setCustomSeriesBucket] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [salesFetching, setSalesFetching] = useState(true)
  const [salesError, setSalesError] = useState<string | null>(null)
  const [productsFetching, setProductsFetching] = useState(false)
  const [productsError, setProductsError] = useState<string | null>(null)
  const [funnelFetching, setFunnelFetching] = useState(false)
  const [funnelError, setFunnelError] = useState<string | null>(null)
  const [abandonedFetching, setAbandonedFetching] = useState(false)
  const [abandonedError, setAbandonedError] = useState<string | null>(null)
  
  const [salesData, setSalesData] = useState<any>(null)
  const [productsData, setProductsData] = useState<any>(null)
  const [funnelData, setFunnelData] = useState<any>(null)
  const [abandonedData, setAbandonedData] = useState<any>(null)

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
    if (activeTab !== 'sales') return
    let cancelled = false
    setSalesFetching(true)
    setSalesError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/sales?${q}`)
        if (!res.ok) throw new Error('Failed to fetch sales data')
        const data = await res.json()
        if (!cancelled) {
          setSalesData(data)
          setSalesError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setSalesError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setSalesFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  useEffect(() => {
    if (activeTab !== 'sales-by-product') return
    let cancelled = false
    setProductsFetching(true)
    setProductsError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsPeriodQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
        })
        const res = await fetch(`/api/admin/analytics/sales/products?${q}`)
        if (!res.ok) throw new Error('Failed to fetch products data')
        const data = await res.json()
        if (!cancelled) {
          setProductsData(data)
          setProductsError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setProductsError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setProductsFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd])
  
  useEffect(() => {
    if (activeTab !== 'purchase-funnel') return
    let cancelled = false
    setFunnelFetching(true)
    setFunnelError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/sales/funnel?${q}`)
        if (!res.ok) throw new Error('Failed to fetch funnel data')
        const data = await res.json()
        if (!cancelled) {
          setFunnelData(data)
          setFunnelError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setFunnelError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setFunnelFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  useEffect(() => {
    if (activeTab !== 'abandoned-cart') return
    let cancelled = false
    setAbandonedFetching(true)
    setAbandonedError(null)
    const run = async () => {
      try {
        const q = buildAdminAnalyticsQueryString({
          period,
          chartTimeMode,
          customStart,
          customEnd,
          customSeriesBucket,
        })
        const res = await fetch(`/api/admin/analytics/sales/abandoned?${q}`)
        if (!res.ok) throw new Error('Failed to fetch abandoned cart data')
        const data = await res.json()
        if (!cancelled) {
          setAbandonedData(data)
          setAbandonedError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setAbandonedError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setAbandonedFetching(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeTab, period, chartTimeMode, customStart, customEnd, customSeriesBucket])
  
  const calculateBarHeight = (value: number, maxValue: number) => {
    if (maxValue === 0) return 0
    return (value / maxValue) * 100
  }

  return (
    <div className="admin-sales">
      {/* Header */}
      <div className="admin-sales-header">
        <div className="admin-sales-header-left">
          <h1 className="admin-sales-title">Sales</h1>
          <div className="admin-traffic-cookie-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            Cookie Banner Enabled
          </div>
        </div>
        <div className="admin-sales-header-right">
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
      <div className="admin-sales-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`admin-sales-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Sales Tab Content */}
      {activeTab === 'sales' && (
        <>
          {salesError && !salesData && (
            <div className="p-8 text-center text-red-600">Error: {salesError}</div>
          )}
          {salesFetching && !salesData && !salesError && (
            <AnalyticsTabSkeleton statCount={7} chartRows={2} />
          )}
          {salesData && (
            <AnalyticsRefreshWrap refreshing={salesFetching}>
              {salesError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {salesError}
                </p>
              ) : null}
            <>
              {/* Stats Cards */}
              <div className="admin-sales-stats-grid">
                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">REVENUE</div>
                  <div className="admin-sales-stat-value">{formatCurrency(salesData.stats.revenue.value)}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.revenue.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.revenue.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">UNITS SOLD</div>
                  <div className="admin-sales-stat-value">{salesData.stats.units_sold.value}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.units_sold.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.units_sold.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">CHECKOUTS</div>
                  <div className="admin-sales-stat-value">{salesData.stats.checkouts.value}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.checkouts.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.checkouts.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">ORDERS</div>
                  <div className="admin-sales-stat-value">{salesData.stats.orders.value}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.orders.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.orders.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">CONV. RATE</div>
                  <div className="admin-sales-stat-value">{salesData.stats.conversion_rate.value.toFixed(2)}%</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.conversion_rate.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.conversion_rate.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">AOV</div>
                  <div className="admin-sales-stat-value">{formatCurrency(salesData.stats.aov.value)}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.aov.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.aov.change.display} mo/mo
                  </div>
                </div>

                <div className="admin-sales-stat-card">
                  <div className="admin-sales-stat-label">RPV</div>
                  <div className="admin-sales-stat-value">{formatCurrency(salesData.stats.rpv.value)}</div>
                  <div className={`admin-sales-stat-change ${salesData.stats.rpv.change.isPositive ? 'positive' : 'negative'}`}>
                    {salesData.stats.rpv.change.display} mo/mo
                  </div>
                </div>
              </div>

              {/* Revenue Chart */}
              <div className="admin-sales-chart-section">
                <div className="admin-sales-chart-header">
                  <div>
                    <h3 className="admin-sales-chart-title">Revenue</h3>
                    <div className="admin-sales-chart-meta">
                      {new Date(salesData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(salesData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {formatCurrency(salesData.stats.revenue.value)} Total <span className="admin-sales-chart-change">{salesData.stats.revenue.change.display} mo/mo</span>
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
                    selectClassName="admin-sales-chart-select"
                  />
                </div>

                {(() => {
                  const timeSeries = salesData.timeSeries || []
                  const maxRevenue = Math.max(...timeSeries.map((d: any) => d.revenue), 1)
                  const yAxisValues = [
                    Math.ceil(maxRevenue / 1000) * 1000 * 0.75,
                    Math.ceil(maxRevenue / 1000) * 1000 * 0.5,
                    Math.ceil(maxRevenue / 1000) * 1000 * 0.25,
                    0
                  ]
                  const pathData = generateLinePath(timeSeries.map((d: any) => ({ date: d.date, visits: d.revenue })), maxRevenue)
                  const xAxisLabels = generateXAxisLabels(
                    new Date(salesData.dateRange.start),
                    new Date(salesData.dateRange.end),
                    apiGranularity as 'daily' | 'weekly' | 'monthly'
                  )
                  
                  return (
                    <div className="admin-sales-line-chart">
                      <div className="admin-sales-line-chart-y-axis">
                        {yAxisValues.map((val, i) => (
                          <span key={i}>{formatCurrency(val)}</span>
                        ))}
                      </div>
                      <AnalyticsChartXScroll
                        seriesLength={timeSeries.length}
                        labelCount={xAxisLabels.length}
                        innerClassName="admin-sales-line-chart-content"
                      >
                        <svg viewBox="0 0 1200 300" className="admin-sales-line-svg">
                          {/* Grid lines */}
                          <line x1="0" y1="75" x2="1200" y2="75" stroke="#f3f4f6" strokeWidth="1"/>
                          <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                          <line x1="0" y1="225" x2="1200" y2="225" stroke="#f3f4f6" strokeWidth="1"/>
                          
                          {/* Revenue line */}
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
                            const y = 300 - (item.revenue / maxRevenue) * (300 - 40) - 20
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
                        <div className="admin-sales-line-chart-x-axis">
                          {xAxisLabels.map((label, i) => (
                            <span key={i} dangerouslySetInnerHTML={{ __html: label.label.replace('\n', '<br/>') }} />
                          ))}
                        </div>
                      </AnalyticsChartXScroll>
                    </div>
                  )
                })()}
              </div>

              {/* Bottom Grid */}
              <div className="admin-sales-bottom-grid">
                {/* Top Sources by Revenue */}
                <div className="admin-sales-card">
                  <div className="admin-sales-card-header">
                    <h3 className="admin-sales-card-title">Top Sources by Revenue</h3>
                    <button className="admin-sales-view-link">VIEW SOURCES</button>
                  </div>
                  <div className="admin-sales-card-meta">
                    {new Date(salesData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(salesData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • 100% of {formatCurrency(salesData.stats.revenue.value)} Revenue
                  </div>
                  {(() => {
                    const topSources = salesData.topSources || []
                    const maxRevenue = Math.max(...topSources.map((s: any) => s.revenue), 1)
                    const yAxisMax = Math.ceil(maxRevenue / 2000) * 2000
                    return (
                      <div className="admin-sales-bar-chart">
                        <div className="admin-sales-bar-chart-y-axis">
                          <span>{formatCurrency(yAxisMax * 0.83)}</span>
                          <span>{formatCurrency(yAxisMax * 0.67)}</span>
                          <span>{formatCurrency(yAxisMax * 0.5)}</span>
                          <span>{formatCurrency(yAxisMax * 0.33)}</span>
                          <span>{formatCurrency(yAxisMax * 0.17)}</span>
                          <span>$0</span>
                        </div>
                        <div className="admin-sales-bar-chart-bars">
                          {topSources.slice(0, 5).map((source: any, i: number) => {
                            const height = calculateBarHeight(source.revenue, maxRevenue)
                            return (
                              <div key={i} className="admin-sales-bar-group">
                                <div className="admin-sales-bar-wrapper">
                                  <div 
                                    className="admin-sales-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-sales-bar-label">{source.source}</div>
                                <div className="admin-sales-bar-value">{formatCurrency(source.revenue)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-sales-bar-chart-x-label">TOP SOURCES</div>
                      </div>
                    )
                  })()}
                </div>

                {/* Top Devices by Revenue */}
                <div className="admin-sales-card">
                  <div className="admin-sales-card-header">
                    <h3 className="admin-sales-card-title">Top Devices by Revenue</h3>
                  </div>
                  <div className="admin-sales-card-meta">
                    {new Date(salesData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(salesData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • 100% of {formatCurrency(salesData.stats.revenue.value)} Revenue
                  </div>
                  {(() => {
                    const topDevices = salesData.topDevices || []
                    const maxRevenue = Math.max(...topDevices.map((d: any) => d.revenue), 1)
                    const yAxisMax = Math.ceil(maxRevenue / 1500) * 1500
                    return (
                      <div className="admin-sales-bar-chart">
                        <div className="admin-sales-bar-chart-y-axis">
                          <span>{formatCurrency(yAxisMax * 0.75)}</span>
                          <span>{formatCurrency(yAxisMax * 0.5)}</span>
                          <span>{formatCurrency(yAxisMax * 0.25)}</span>
                          <span>$0</span>
                        </div>
                        <div className="admin-sales-bar-chart-bars">
                          {topDevices.slice(0, 5).map((device: any, i: number) => {
                            const height = calculateBarHeight(device.revenue, maxRevenue)
                            return (
                              <div key={i} className="admin-sales-bar-group">
                                <div className="admin-sales-bar-wrapper">
                                  <div 
                                    className="admin-sales-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-sales-bar-label">{device.device.charAt(0).toUpperCase() + device.device.slice(1)}</div>
                                <div className="admin-sales-bar-value">{formatCurrency(device.revenue)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-sales-bar-chart-x-label">TOP DEVICES</div>
                      </div>
                    )
                  })()}
                </div>

                {/* Top Products by Revenue */}
                <div className="admin-sales-card admin-sales-products-card">
                  <div className="admin-sales-card-header">
                    <h3 className="admin-sales-card-title">Top Products by Revenue</h3>
                    <button className="admin-sales-view-link" onClick={() => setActiveTab('sales-by-product')}>VIEW PRODUCTS</button>
                  </div>
                  <div className="admin-sales-card-meta">
                    {new Date(salesData.dateRange.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(salesData.dateRange.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • 100% of {formatCurrency(salesData.stats.revenue.value)} Revenue
                  </div>
                  {(() => {
                    const topProducts = salesData.topProducts || []
                    const maxRevenue = Math.max(...topProducts.map((p: any) => p.revenue), 1)
                    const yAxisMax = Math.ceil(maxRevenue / 1000) * 1000
                    return (
                      <div className="admin-sales-bar-chart">
                        <div className="admin-sales-bar-chart-y-axis">
                          <span>{formatCurrency(yAxisMax * 0.83)}</span>
                          <span>{formatCurrency(yAxisMax * 0.67)}</span>
                          <span>{formatCurrency(yAxisMax * 0.5)}</span>
                          <span>{formatCurrency(yAxisMax * 0.33)}</span>
                          <span>{formatCurrency(yAxisMax * 0.17)}</span>
                          <span>$0</span>
                        </div>
                        <div className="admin-sales-bar-chart-bars">
                          {topProducts.slice(0, 6).map((product: any, i: number) => {
                            const height = calculateBarHeight(product.revenue, maxRevenue)
                            const label = product.name.length > 20 ? product.name.substring(0, 20) + '...' : product.name
                            return (
                              <div key={i} className="admin-sales-bar-group">
                                <div className="admin-sales-bar-wrapper">
                                  <div 
                                    className="admin-sales-bar" 
                                    style={{ height: `${height}%` }}
                                  ></div>
                                </div>
                                <div className="admin-sales-bar-label">{label}</div>
                                <div className="admin-sales-bar-value">{formatCurrency(product.revenue)}</div>
                              </div>
                            )
                          })}
                        </div>
                        <div className="admin-sales-bar-chart-x-label">TOP PRODUCTS</div>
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

      {/* Sales by Product Tab Content */}
      {activeTab === 'sales-by-product' && (
        <>
          {productsError && !productsData && (
            <div className="p-8 text-center text-red-600">Error: {productsError}</div>
          )}
          {productsFetching && !productsData && !productsError && (
            <AnalyticsTabSkeleton statCount={0} chartRows={2} />
          )}
          {productsData && (
            <AnalyticsRefreshWrap refreshing={productsFetching}>
              {productsError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {productsError}
                </p>
              ) : null}
            <>
              <div className="admin-sales-product-chart-section">
                <div className="admin-sales-chart-header">
                  <div>
                    <h3 className="admin-sales-chart-title">Top Products by Revenue</h3>
                    <div className="admin-sales-chart-meta">
                      {formatAnalyticsRange(productsData.dateRange.start, productsData.dateRange.end)}
                    </div>
                  </div>
                  <div className="admin-sales-header-search">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8"/>
                      <path d="m21 21-4.35-4.35"/>
                    </svg>
                    <input type="text" placeholder="Search" className="admin-sales-search-input" disabled />
                  </div>
                </div>

                <div className="admin-sales-product-bar-chart">
                  {(() => {
                    const chart = productsData.topProductsChart || []
                    const maxRev = Math.max(...chart.map((p: any) => p.value), 1)
                    const tick = Math.ceil(maxRev / 5 / 100) * 100 || 1
                    const yTicks = [5, 4, 3, 2, 1, 0].map((i) => formatCurrency((tick * i) / 5))
                    return (
                      <>
                        <div className="admin-sales-bar-chart-y-axis">
                          {yTicks.map((t, i) => (
                            <span key={i}>{t}</span>
                          ))}
                        </div>
                        <div className="admin-sales-bar-chart-bars admin-sales-product-bars">
                          {chart.length === 0 ? (
                            <div className="p-4 text-gray-500">No product sales in this period.</div>
                          ) : (
                            chart.map((bar: any, i: number) => (
                              <div key={i} className="admin-sales-bar-group">
                                <div className="admin-sales-bar-wrapper">
                                  <div
                                    className="admin-sales-bar"
                                    style={{ height: `${bar.height}%` }}
                                  />
                                </div>
                                <div className="admin-sales-bar-label">{bar.label}</div>
                                <div className="admin-sales-bar-value">{formatCurrency(bar.value)}</div>
                              </div>
                            ))
                          )}
                        </div>
                      </>
                    )
                  })()}
                  <div className="admin-sales-bar-chart-x-label">PRODUCT</div>
                </div>
              </div>

              <div className="admin-sales-products-table-section">
                <h3 className="admin-sales-products-table-title">Products</h3>

                <div className="admin-sales-products-table">
                  <table>
                    <thead>
                      <tr>
                        <th className="text-left">Name</th>
                        <th className="text-left">Channel</th>
                        <th className="text-right">
                          Revenue
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6"/>
                          </svg>
                        </th>
                        <th className="text-right">Units Sold</th>
                        <th className="text-right">Orders</th>
                        <th className="text-right">Views</th>
                        <th className="text-right">Conv. Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(productsData.productsTable || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-gray-500">
                            No product sales in this period.
                          </td>
                        </tr>
                      ) : (
                        (productsData.productsTable || []).map((row: any) => (
                          <tr key={row.id}>
                            <td className="admin-sales-product-name">
                              <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                              {row.name}
                            </td>
                            <td>{row.channel}</td>
                            <td className="text-right">{formatCurrency(row.revenue)}</td>
                            <td className="text-right">{row.units_sold}</td>
                            <td className="text-right">{row.orders}</td>
                            <td className="text-right">{row.views}</td>
                            <td className="text-right">{row.conversion_rate.toFixed(2)}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}

      {/* Purchase Funnel Tab Content */}
      {activeTab === 'purchase-funnel' && (
        <>
          {funnelError && !funnelData && (
            <div className="p-8 text-center text-red-600">Error: {funnelError}</div>
          )}
          {funnelFetching && !funnelData && !funnelError && (
            <AnalyticsTabSkeleton statCount={0} chartRows={2} />
          )}
          {funnelData && (
            <AnalyticsRefreshWrap refreshing={funnelFetching}>
              {funnelError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {funnelError}
                </p>
              ) : null}
          <>
          <div className="admin-funnel-section">
            <div className="admin-funnel-header">
              <div>
                <h3 className="admin-funnel-title">
                  Purchase Funnel
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline-block', marginLeft: '0.5rem', verticalAlign: 'middle' }}>
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01"/>
                  </svg>
                </h3>
                <div className="admin-funnel-meta">
                  {formatAnalyticsRange(funnelData.dateRange.start, funnelData.dateRange.end)}
                </div>
              </div>
              <div className="admin-funnel-search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
                <input type="text" placeholder="Filter Products" className="admin-funnel-search-input" disabled />
              </div>
            </div>

            <div className="admin-funnel-chart">
              <div className="admin-funnel-stage admin-funnel-visits">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">{funnelData.funnel.visits.label}</div>
                  <div className="admin-funnel-stage-value">{Number(funnelData.funnel.visits.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-funnel-stage-percent">{Math.round(funnelData.funnel.visits.percentage)}%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-viewed">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">{funnelData.funnel.viewed_product.label}</div>
                  <div className="admin-funnel-stage-value">{Number(funnelData.funnel.viewed_product.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-funnel-stage-percent">{Math.round(funnelData.funnel.viewed_product.percentage)}%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-added">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">{funnelData.funnel.added_to_cart.label}</div>
                  <div className="admin-funnel-stage-value">{Number(funnelData.funnel.added_to_cart.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-funnel-stage-percent">{Math.round(funnelData.funnel.added_to_cart.percentage)}%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-purchased">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">{funnelData.funnel.purchased.label}</div>
                  <div className="admin-funnel-stage-value">{Number(funnelData.funnel.purchased.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-funnel-stage-percent">{Math.round(funnelData.funnel.purchased.percentage)}%</div>
              </div>

              <div className="admin-funnel-label">STAGE OF PURCHASE FUNNEL</div>
            </div>
          </div>

          {(() => {
            const ts = funnelData.timeSeries || []
            const maxY = Math.max(
              1,
              ...ts.flatMap((t: any) => [
                t.visits || 0,
                t.product_view || 0,
                t.add_to_cart || 0,
                t.purchase || 0,
              ])
            )
            const pathVisits = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.visits || 0 })),
              maxY
            )
            const pathPv = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.product_view || 0 })),
              maxY
            )
            const pathCart = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.add_to_cart || 0 })),
              maxY
            )
            const pathPur = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.purchase || 0 })),
              maxY
            )
            const yLabels = [1, 0.8, 0.6, 0.4, 0.2, 0].map((r) =>
              Math.round(maxY * r).toLocaleString('en-US')
            )
            const xLabels = generateXAxisLabels(
              new Date(funnelData.dateRange.start),
              new Date(funnelData.dateRange.end),
              apiGranularity as 'daily' | 'weekly' | 'monthly'
            )
            return (
          <div className="admin-funnel-trends-section">
            <div className="admin-funnel-trends-header">
              <div>
                <h3 className="admin-funnel-trends-title">
                  Purchase Funnel Trends
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline-block', marginLeft: '0.5rem', verticalAlign: 'middle' }}>
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01"/>
                  </svg>
                </h3>
                <div className="admin-funnel-trends-meta">
                  {formatAnalyticsRange(funnelData.dateRange.start, funnelData.dateRange.end)} · {apiGranularity} counts (shared scale)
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
                selectClassName="admin-funnel-trends-select"
              />
            </div>

            <div className="admin-funnel-trends-chart">
              <div className="admin-funnel-trends-y-axis">
                {yLabels.map((lab, i) => (
                  <span key={i}>{lab}</span>
                ))}
              </div>
              <AnalyticsChartXScroll
                seriesLength={ts.length}
                labelCount={xLabels.length}
                innerClassName="admin-funnel-trends-content"
              >
                <svg viewBox="0 0 1200 300" className="admin-funnel-trends-svg">
                  <line x1="0" y1="50" x2="1200" y2="50" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="100" x2="1200" y2="100" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="200" x2="1200" y2="200" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="250" x2="1200" y2="250" stroke="#f3f4f6" strokeWidth="1"/>
                  {pathVisits && (
                    <path d={pathVisits} fill="none" stroke="#3b82f6" strokeWidth="2" />
                  )}
                  {pathPv && (
                    <path d={pathPv} fill="none" stroke="#f97316" strokeWidth="2" />
                  )}
                  {pathCart && (
                    <path d={pathCart} fill="none" stroke="#14b8a6" strokeWidth="2" />
                  )}
                  {pathPur && (
                    <path d={pathPur} fill="none" stroke="#ec4899" strokeWidth="2" />
                  )}
                </svg>

                <div className="admin-funnel-trends-x-axis">
                  {xLabels.map((lab, i) => (
                    <span key={i} dangerouslySetInnerHTML={{ __html: lab.label.replace('\n', '<br/>') }} />
                  ))}
                </div>
                <div className="admin-funnel-trends-label">{apiGranularity[0].toUpperCase() + apiGranularity.slice(1)} event counts (max {maxY.toLocaleString('en-US')})</div>
              </AnalyticsChartXScroll>
            </div>

            <div className="admin-funnel-trends-legend">
              <div className="admin-funnel-legend-item">
                <div className="admin-funnel-legend-circle" style={{ background: '#3b82f6' }}></div>
                <span>Visits</span>
              </div>
              <div className="admin-funnel-legend-item">
                <div className="admin-funnel-legend-circle" style={{ background: '#f97316' }}></div>
                <span>Viewed Product</span>
              </div>
              <div className="admin-funnel-legend-item">
                <div className="admin-funnel-legend-circle" style={{ background: '#14b8a6' }}></div>
                <span>Added to Cart</span>
              </div>
              <div className="admin-funnel-legend-item">
                <div className="admin-funnel-legend-circle" style={{ background: '#ec4899' }}></div>
                <span>Purchased (paid orders)</span>
              </div>
            </div>
          </div>
            )
          })()}
          </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}

      {/* Abandoned Cart Tab Content */}
      {activeTab === 'abandoned-cart' && (
        <>
          {abandonedError && !abandonedData && (
            <div className="p-8 text-center text-red-600">Error: {abandonedError}</div>
          )}
          {abandonedFetching && !abandonedData && !abandonedError && (
            <AnalyticsTabSkeleton statCount={0} chartRows={2} />
          )}
          {abandonedData && (
            <AnalyticsRefreshWrap refreshing={abandonedFetching}>
              {abandonedError ? (
                <p className="admin-analytics-stale-error" role="alert">
                  Could not refresh data: {abandonedError}
                </p>
              ) : null}
          <>
          <div className="admin-abandoned-section">
            <div className="admin-abandoned-header">
              <div>
                <h3 className="admin-abandoned-title">
                  Abandoned Cart
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline-block', marginLeft: '0.5rem', verticalAlign: 'middle' }}>
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01"/>
                  </svg>
                </h3>
                <div className="admin-abandoned-meta">
                  {formatAnalyticsRange(abandonedData.dateRange.start, abandonedData.dateRange.end)}
                </div>
              </div>
            </div>

            <div className="admin-abandoned-info">
              The industry average for abandoned cart rate is around 70%.
            </div>

            <div className="admin-abandoned-chart">
              <div className="admin-abandoned-stage admin-abandoned-carts">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">{abandonedData.funnel.carts.label}</div>
                  <div className="admin-abandoned-stage-value">{Number(abandonedData.funnel.carts.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-abandoned-stage-percent">{Math.round(abandonedData.funnel.carts.percentage)}%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-abandoned">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">{abandonedData.funnel.abandoned.label}</div>
                  <div className="admin-abandoned-stage-value">{Number(abandonedData.funnel.abandoned.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-abandoned-stage-percent">{Math.round(abandonedData.funnel.abandoned.percentage)}%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-recoverable">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">{abandonedData.funnel.recoverable.label}</div>
                  <div className="admin-abandoned-stage-value">{Number(abandonedData.funnel.recoverable.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-abandoned-stage-percent">{Math.round(abandonedData.funnel.recoverable.percentage)}%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-emailed">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">{abandonedData.funnel.emailed.label}</div>
                  <div className="admin-abandoned-stage-value">{Number(abandonedData.funnel.emailed.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-abandoned-stage-percent">{Math.round(abandonedData.funnel.emailed.percentage)}%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-recovered">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">{abandonedData.funnel.recovered.label}</div>
                  <div className="admin-abandoned-stage-value">{Number(abandonedData.funnel.recovered.value).toLocaleString('en-US')}</div>
                </div>
                <div className="admin-abandoned-stage-percent">{Math.round(abandonedData.funnel.recovered.percentage)}%</div>
              </div>

              <div className="admin-abandoned-label">STAGE OF ABANDONED CART FUNNEL</div>
            </div>
          </div>

          {(() => {
            const ts = abandonedData.timeSeries || []
            const maxY = Math.max(
              1,
              ...ts.flatMap((t: any) => [
                t.carts || 0,
                t.abandoned || 0,
                t.recoverable || 0,
                t.emailed || 0,
                t.recovered || 0,
              ])
            )
            const pathCarts = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.carts || 0 })),
              maxY
            )
            const pathAb = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.abandoned || 0 })),
              maxY
            )
            const pathRec = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.recoverable || 0 })),
              maxY
            )
            const pathEmail = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.emailed || 0 })),
              maxY
            )
            const pathRecovered = generateLinePath(
              ts.map((t: any) => ({ date: t.date, visits: t.recovered || 0 })),
              maxY
            )
            const yLabels = [1, 0.8, 0.6, 0.4, 0.2, 0].map((r) =>
              Math.round(maxY * r).toLocaleString('en-US')
            )
            const xLabels = generateXAxisLabels(
              new Date(abandonedData.dateRange.start),
              new Date(abandonedData.dateRange.end),
              'daily'
            )
            return (
          <div className="admin-abandoned-trends-section">
            <div className="admin-abandoned-trends-header">
              <div>
                <h3 className="admin-abandoned-trends-title">Abandonment Trends</h3>
                <div className="admin-abandoned-trends-meta">
                  {formatAnalyticsRange(abandonedData.dateRange.start, abandonedData.dateRange.end)} · daily series (shared scale)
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
                selectClassName="admin-abandoned-trends-select"
                showSeriesBucket={false}
              />
            </div>

            <div className="admin-abandoned-trends-chart">
              <div className="admin-abandoned-trends-y-axis">
                {yLabels.map((lab, i) => (
                  <span key={i}>{lab}</span>
                ))}
              </div>
              <AnalyticsChartXScroll
                seriesLength={ts.length}
                labelCount={xLabels.length}
                innerClassName="admin-abandoned-trends-content"
              >
                <svg viewBox="0 0 1200 300" className="admin-abandoned-trends-svg">
                  <line x1="0" y1="50" x2="1200" y2="50" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="100" x2="1200" y2="100" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="200" x2="1200" y2="200" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="250" x2="1200" y2="250" stroke="#f3f4f6" strokeWidth="1"/>
                  {pathCarts && <path d={pathCarts} fill="none" stroke="#3b82f6" strokeWidth="2" />}
                  {pathAb && <path d={pathAb} fill="none" stroke="#f97316" strokeWidth="2" />}
                  {pathRec && <path d={pathRec} fill="none" stroke="#14b8a6" strokeWidth="2" />}
                  {pathEmail && <path d={pathEmail} fill="none" stroke="#ec4899" strokeWidth="2" />}
                  {pathRecovered && <path d={pathRecovered} fill="none" stroke="#ef4444" strokeWidth="2" />}
                </svg>

                <div className="admin-abandoned-trends-x-axis">
                  {xLabels.map((lab, i) => (
                    <span key={i} dangerouslySetInnerHTML={{ __html: lab.label.replace('\n', '<br/>') }} />
                  ))}
                </div>
                <div className="admin-abandoned-trends-label">Daily counts (max {maxY.toLocaleString('en-US')})</div>
              </AnalyticsChartXScroll>
            </div>

            <div className="admin-abandoned-trends-legend">
              <div className="admin-abandoned-legend-item">
                <div className="admin-abandoned-legend-circle" style={{ background: '#3b82f6' }}></div>
                <span>Carts</span>
              </div>
              <div className="admin-abandoned-legend-item">
                <div className="admin-abandoned-legend-circle" style={{ background: '#f97316' }}></div>
                <span>Abandoned</span>
              </div>
              <div className="admin-abandoned-legend-item">
                <div className="admin-abandoned-legend-circle" style={{ background: '#14b8a6' }}></div>
                <span>Recoverable</span>
              </div>
              <div className="admin-abandoned-legend-item">
                <div className="admin-abandoned-legend-circle" style={{ background: '#ec4899' }}></div>
                <span>Emailed</span>
              </div>
              <div className="admin-abandoned-legend-item">
                <div className="admin-abandoned-legend-circle" style={{ background: '#ef4444' }}></div>
                <span>Recovered</span>
              </div>
            </div>
          </div>
            )
          })()}
          </>
            </AnalyticsRefreshWrap>
          )}
        </>
      )}
    </div>
  )
}
