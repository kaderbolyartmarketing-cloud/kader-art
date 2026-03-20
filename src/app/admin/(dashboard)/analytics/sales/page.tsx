'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { formatNumber, formatCurrency, generateXAxisLabels, generateLinePath } from '../../../../../lib/analytics/queries'

const tabs = [
  { id: 'sales', name: 'Sales' },
  { id: 'sales-by-product', name: 'Sales by Product' },
  { id: 'purchase-funnel', name: 'Purchase Funnel' },
  { id: 'abandoned-cart', name: 'Abandoned Cart' },
]

export default function SalesAnalytics() {
  const [activeTab, setActiveTab] = useState('sales')
  const [period, setPeriod] = useState('Last 30 Days')
  const [granularity, setGranularity] = useState('daily')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [salesData, setSalesData] = useState<any>(null)
  const [productsData, setProductsData] = useState<any>(null)
  const [funnelData, setFunnelData] = useState<any>(null)
  const [abandonedData, setAbandonedData] = useState<any>(null)
  
  // Fetch sales data
  useEffect(() => {
    const fetchSalesData = async () => {
      if (activeTab !== 'sales') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/sales?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch sales data')
        const data = await res.json()
        setSalesData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchSalesData()
  }, [activeTab, period, granularity])
  
  // Fetch products data
  useEffect(() => {
    const fetchProductsData = async () => {
      if (activeTab !== 'sales-by-product') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/sales/products?period=${encodeURIComponent(period)}`)
        if (!res.ok) throw new Error('Failed to fetch products data')
        const data = await res.json()
        setProductsData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchProductsData()
  }, [activeTab, period])
  
  // Fetch funnel data
  useEffect(() => {
    const fetchFunnelData = async () => {
      if (activeTab !== 'purchase-funnel') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/sales/funnel?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch funnel data')
        const data = await res.json()
        setFunnelData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchFunnelData()
  }, [activeTab, period, granularity])
  
  // Fetch abandoned cart data
  useEffect(() => {
    const fetchAbandonedData = async () => {
      if (activeTab !== 'abandoned-cart') return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/admin/analytics/sales/abandoned?period=${encodeURIComponent(period)}&granularity=${granularity}`)
        if (!res.ok) throw new Error('Failed to fetch abandoned cart data')
        const data = await res.json()
        setAbandonedData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetchAbandonedData()
  }, [activeTab, period, granularity])
  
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
          {loading && <div className="p-8 text-center">Loading...</div>}
          {error && <div className="p-8 text-center text-red-600">Error: {error}</div>}
          {!loading && !error && salesData && (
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
                  <select 
                    className="admin-sales-chart-select"
                    value={granularity}
                    onChange={(e) => setGranularity(e.target.value)}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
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
                    granularity as 'daily' | 'weekly' | 'monthly'
                  )
                  
                  return (
                    <div className="admin-sales-line-chart">
                      <div className="admin-sales-line-chart-y-axis">
                        {yAxisValues.map((val, i) => (
                          <span key={i}>{formatCurrency(val)}</span>
                        ))}
                      </div>
                      <div className="admin-sales-line-chart-content">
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
                      </div>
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
          )}
        </>
      )}

      {/* Sales by Product Tab Content */}
      {activeTab === 'sales-by-product' && (
        <>
          {/* Top Products Chart */}
          <div className="admin-sales-product-chart-section">
            <div className="admin-sales-chart-header">
              <div>
                <h3 className="admin-sales-chart-title">Top Products by Revenue</h3>
                <div className="admin-sales-chart-meta">Oct 5 - Nov 3, 2025</div>
              </div>
              <div className="admin-sales-header-search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
                <input type="text" placeholder="Search" className="admin-sales-search-input" />
              </div>
            </div>

            <div className="admin-sales-product-bar-chart">
              <div className="admin-sales-bar-chart-y-axis">
                <span>$5K</span>
                <span>$4K</span>
                <span>$3K</span>
                <span>$2K</span>
                <span>$1K</span>
                <span>$0</span>
              </div>
              <div className="admin-sales-bar-chart-bars admin-sales-product-bars">
                {[
                  { label: 'Homme & Femme...', value: '$4,200.00', height: 84 },
                  { label: 'Hurry herd (PRINT)', value: '$1,825.00', height: 36.5 },
                  { label: 'Light after dark', value: '$1,275.00', height: 25.5 },
                  { label: 'Migration printed in...', value: '$1,275.00', height: 25.5 },
                  { label: 'Textile #28', value: '$250.00', height: 5 },
                  { label: 'Textile #29', value: '$250.00', height: 5 },
                ].map((bar, i) => (
                  <div key={i} className="admin-sales-bar-group">
                    <div className="admin-sales-bar-wrapper">
                      <div 
                        className="admin-sales-bar" 
                        style={{ height: `${bar.height}%` }}
                      ></div>
                    </div>
                    <div className="admin-sales-bar-label">{bar.label}</div>
                    <div className="admin-sales-bar-value">{bar.value}</div>
                  </div>
                ))}
              </div>
              <div className="admin-sales-bar-chart-x-label">PRODUCT</div>
            </div>
          </div>

          {/* Products Table */}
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
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Homme & Femme (Print) (Individual or Pair)
                    </td>
                    <td>Website</td>
                    <td className="text-right">$4,200.00</td>
                    <td className="text-right">3</td>
                    <td className="text-right">2</td>
                    <td className="text-right">139</td>
                    <td className="text-right">1.44%</td>
                  </tr>
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Hurry herd  (PRINT)
                    </td>
                    <td>Website</td>
                    <td className="text-right">$1,825.00</td>
                    <td className="text-right">1</td>
                    <td className="text-right">1</td>
                    <td className="text-right">41</td>
                    <td className="text-right">2.44%</td>
                  </tr>
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Light after dark
                    </td>
                    <td>Website</td>
                    <td className="text-right">$1,275.00</td>
                    <td className="text-right">1</td>
                    <td className="text-right">1</td>
                    <td className="text-right">27</td>
                    <td className="text-right">3.70%</td>
                  </tr>
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Migration printed in Burkina Faso (Print)
                    </td>
                    <td>Website</td>
                    <td className="text-right">$1,275.00</td>
                    <td className="text-right">1</td>
                    <td className="text-right">1</td>
                    <td className="text-right">111</td>
                    <td className="text-right">0.90%</td>
                  </tr>
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Textile #28
                    </td>
                    <td>Website</td>
                    <td className="text-right">$250.00</td>
                    <td className="text-right">1</td>
                    <td className="text-right">1</td>
                    <td className="text-right">5</td>
                    <td className="text-right">20.00%</td>
                  </tr>
                  <tr>
                    <td className="admin-sales-product-name">
                      <Image src="/placeholder-image.jpg" alt="" width={40} height={40} className="admin-sales-product-image" />
                      Textile #29
                    </td>
                    <td>Website</td>
                    <td className="text-right">$250.00</td>
                    <td className="text-right">1</td>
                    <td className="text-right">1</td>
                    <td className="text-right">10</td>
                    <td className="text-right">10.00%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Purchase Funnel Tab Content */}
      {activeTab === 'purchase-funnel' && (
        <>
          {/* Purchase Funnel Visualization */}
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
                <div className="admin-funnel-meta">Oct 5 - Nov 3, 2025</div>
              </div>
              <div className="admin-funnel-search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
                <input type="text" placeholder="Filter Products" className="admin-funnel-search-input" />
              </div>
            </div>

            <div className="admin-funnel-chart">
              <div className="admin-funnel-stage admin-funnel-visits">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">Visits</div>
                  <div className="admin-funnel-stage-value">8,122</div>
                </div>
                <div className="admin-funnel-stage-percent">34%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-viewed">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">Viewed Product</div>
                  <div className="admin-funnel-stage-value">2,745</div>
                </div>
                <div className="admin-funnel-stage-percent">2%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-added">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">Added to Cart</div>
                  <div className="admin-funnel-stage-value">53</div>
                </div>
                <div className="admin-funnel-stage-percent">13%</div>
              </div>

              <div className="admin-funnel-stage admin-funnel-purchased">
                <div className="admin-funnel-stage-bar"></div>
                <div className="admin-funnel-stage-info">
                  <div className="admin-funnel-stage-label">Purchased</div>
                  <div className="admin-funnel-stage-value">7</div>
                </div>
              </div>

              <div className="admin-funnel-label">STAGE OF PURCHASE FUNNEL</div>
            </div>
          </div>

          {/* Purchase Funnel Trends */}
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
                <div className="admin-funnel-trends-meta">Oct 5 - Nov 3, 2025</div>
              </div>
              <select className="admin-funnel-trends-select">
                <option>Daily</option>
                <option>Weekly</option>
                <option>Monthly</option>
              </select>
            </div>

            <div className="admin-funnel-trends-chart">
              <div className="admin-funnel-trends-y-axis">
                <span>100%</span>
                <span>80%</span>
                <span>60%</span>
                <span>40%</span>
                <span>20%</span>
                <span>0%</span>
              </div>
              <div className="admin-funnel-trends-content">
                <svg viewBox="0 0 1200 300" className="admin-funnel-trends-svg">
                  {/* Grid lines */}
                  <line x1="0" y1="50" x2="1200" y2="50" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="100" x2="1200" y2="100" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="200" x2="1200" y2="200" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="250" x2="1200" y2="250" stroke="#f3f4f6" strokeWidth="1"/>
                  
                  {/* Visits - Blue fill */}
                  <path
                    d="M 0 250 L 40 240 L 80 245 L 120 235 L 160 240 L 200 250 L 240 240 L 280 245 L 320 240 L 360 235 L 400 240 L 440 245 L 480 240 L 520 235 L 560 240 L 600 245 L 640 240 L 680 235 L 720 240 L 760 245 L 800 235 L 840 240 L 880 245 L 920 240 L 960 235 L 1000 240 L 1040 245 L 1080 240 L 1120 235 L 1160 240 L 1200 245 L 1200 300 L 0 300 Z"
                    fill="#3b82f6"
                    fillOpacity="0.2"
                  />
                  <path
                    d="M 0 250 L 40 240 L 80 245 L 120 235 L 160 240 L 200 250 L 240 240 L 280 245 L 320 240 L 360 235 L 400 240 L 440 245 L 480 240 L 520 235 L 560 240 L 600 245 L 640 240 L 680 235 L 720 240 L 760 245 L 800 235 L 840 240 L 880 245 L 920 240 L 960 235 L 1000 240 L 1040 245 L 1080 240 L 1120 235 L 1160 240 L 1200 245"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />

                  {/* Viewed Product - Orange fill */}
                  <path
                    d="M 0 210 L 40 200 L 80 205 L 120 195 L 160 200 L 200 210 L 240 200 L 280 205 L 320 200 L 360 195 L 400 200 L 440 205 L 480 200 L 520 205 L 560 210 L 600 215 L 640 220 L 680 215 L 720 220 L 760 225 L 800 220 L 840 225 L 880 230 L 920 225 L 960 220 L 1000 225 L 1040 230 L 1080 225 L 1120 220 L 1160 225 L 1200 230 L 1200 300 L 0 300 Z"
                    fill="#f97316"
                    fillOpacity="0.2"
                  />
                  <path
                    d="M 0 210 L 40 200 L 80 205 L 120 195 L 160 200 L 200 210 L 240 200 L 280 205 L 320 200 L 360 195 L 400 200 L 440 205 L 480 200 L 520 205 L 560 210 L 600 215 L 640 220 L 680 215 L 720 220 L 760 225 L 800 220 L 840 225 L 880 230 L 920 225 L 960 220 L 1000 225 L 1040 230 L 1080 225 L 1120 220 L 1160 225 L 1200 230"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                  />

                  {/* Added to Cart - Teal fill */}
                  <path
                    d="M 0 285 L 40 280 L 80 283 L 120 278 L 160 280 L 200 285 L 240 280 L 280 283 L 320 280 L 360 278 L 400 280 L 440 283 L 480 280 L 520 278 L 560 280 L 600 283 L 640 280 L 680 278 L 720 280 L 760 283 L 800 278 L 840 280 L 880 283 L 920 280 L 960 278 L 1000 280 L 1040 285 L 1080 280 L 1120 278 L 1160 280 L 1200 283 L 1200 300 L 0 300 Z"
                    fill="#14b8a6"
                    fillOpacity="0.2"
                  />
                  <path
                    d="M 0 285 L 40 280 L 80 283 L 120 278 L 160 280 L 200 285 L 240 280 L 280 283 L 320 280 L 360 278 L 400 280 L 440 283 L 480 280 L 520 278 L 560 280 L 600 283 L 640 280 L 680 278 L 720 280 L 760 283 L 800 278 L 840 280 L 880 283 L 920 280 L 960 278 L 1000 280 L 1040 285 L 1080 280 L 1120 278 L 1160 280 L 1200 283"
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth="2"
                  />

                  {/* Purchased - Pink fill */}
                  <path
                    d="M 0 295 L 40 293 L 80 294 L 120 292 L 160 293 L 200 295 L 240 293 L 280 294 L 320 293 L 360 292 L 400 293 L 440 294 L 480 293 L 520 292 L 560 293 L 600 294 L 640 293 L 680 292 L 720 293 L 760 294 L 800 292 L 840 293 L 880 294 L 920 293 L 960 292 L 1000 293 L 1040 295 L 1080 293 L 1120 292 L 1160 293 L 1200 294 L 1200 300 L 0 300 Z"
                    fill="#ec4899"
                    fillOpacity="0.2"
                  />
                  <path
                    d="M 0 295 L 40 293 L 80 294 L 120 292 L 160 293 L 200 295 L 240 293 L 280 294 L 320 293 L 360 292 L 400 293 L 440 294 L 480 293 L 520 292 L 560 293 L 600 294 L 640 293 L 680 292 L 720 293 L 760 294 L 800 292 L 840 293 L 880 294 L 920 293 L 960 292 L 1000 293 L 1040 295 L 1080 293 L 1120 292 L 1160 293 L 1200 294"
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth="2"
                  />
                </svg>

                {/* X-axis labels */}
                <div className="admin-funnel-trends-x-axis">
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
                <div className="admin-funnel-trends-label">TOTAL VISITS</div>
              </div>
            </div>

            {/* Legend */}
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
                <span>Purchased</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Abandoned Cart Tab Content */}
      {activeTab === 'abandoned-cart' && (
        <>
          {/* Abandoned Cart Funnel */}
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
                <div className="admin-abandoned-meta">Oct 5 - Nov 3, 2025</div>
              </div>
            </div>

            <div className="admin-abandoned-info">
              The industry average for abandoned cart rate is around 70%.
            </div>

            <div className="admin-abandoned-chart">
              <div className="admin-abandoned-stage admin-abandoned-carts">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">Carts</div>
                  <div className="admin-abandoned-stage-value">46</div>
                </div>
                <div className="admin-abandoned-stage-percent">85%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-abandoned">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">Abandoned</div>
                  <div className="admin-abandoned-stage-value">39</div>
                </div>
                <div className="admin-abandoned-stage-percent">13%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-recoverable">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">Recoverable</div>
                  <div className="admin-abandoned-stage-value">5</div>
                </div>
                <div className="admin-abandoned-stage-percent">0%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-emailed">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">Emailed</div>
                  <div className="admin-abandoned-stage-value">0</div>
                </div>
                <div className="admin-abandoned-stage-percent">100%</div>
              </div>

              <div className="admin-abandoned-stage admin-abandoned-recovered">
                <div className="admin-abandoned-stage-bar"></div>
                <div className="admin-abandoned-stage-info">
                  <div className="admin-abandoned-stage-label">Recovered</div>
                  <div className="admin-abandoned-stage-value">0</div>
                </div>
              </div>

              <div className="admin-abandoned-label">STAGE OF ABANDONED CART FUNNEL</div>
            </div>
          </div>

          {/* Abandonment Trends */}
          <div className="admin-abandoned-trends-section">
            <div className="admin-abandoned-trends-header">
              <div>
                <h3 className="admin-abandoned-trends-title">Abandonment Trends</h3>
                <div className="admin-abandoned-trends-meta">Oct 5 - Nov 3, 2025</div>
              </div>
              <select className="admin-abandoned-trends-select">
                <option>Daily</option>
                <option>Weekly</option>
                <option>Monthly</option>
              </select>
            </div>

            <div className="admin-abandoned-trends-chart">
              <div className="admin-abandoned-trends-y-axis">
                <span>100%</span>
                <span>80%</span>
                <span>60%</span>
                <span>40%</span>
                <span>20%</span>
                <span>0%</span>
              </div>
              <div className="admin-abandoned-trends-content">
                <svg viewBox="0 0 1200 300" className="admin-abandoned-trends-svg">
                  {/* Grid lines */}
                  <line x1="0" y1="50" x2="1200" y2="50" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="100" x2="1200" y2="100" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="150" x2="1200" y2="150" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="200" x2="1200" y2="200" stroke="#f3f4f6" strokeWidth="1"/>
                  <line x1="0" y1="250" x2="1200" y2="250" stroke="#f3f4f6" strokeWidth="1"/>
                  
                  {/* Carts - Blue */}
                  <path
                    d="M 0 250 L 40 280 L 80 285 L 120 250 L 160 180 L 200 280 L 240 280 L 280 280 L 320 280 L 360 250 L 400 280 L 440 280 L 480 280 L 520 280 L 560 280 L 600 280 L 640 280 L 680 280 L 720 280 L 760 280 L 800 280 L 840 280 L 880 280 L 920 280 L 960 280 L 1000 280 L 1040 280 L 1080 280 L 1120 280 L 1160 280 L 1200 40"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />

                  {/* Abandoned - Orange */}
                  <path
                    d="M 0 200 L 40 250 L 80 150 L 120 280 L 160 280 L 200 170 L 240 180 L 280 180 L 320 180 L 360 170 L 400 180 L 440 180 L 480 180 L 520 180 L 560 180 L 600 180 L 640 180 L 680 180 L 720 180 L 760 180 L 800 170 L 840 180 L 880 180 L 920 180 L 960 180 L 1000 180 L 1040 180 L 1080 165 L 1120 180 L 1160 175 L 1200 180"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                  />

                  {/* Recoverable - Teal */}
                  <path
                    d="M 0 280 L 40 280 L 80 200 L 120 280 L 160 280 L 200 280 L 240 280 L 280 280 L 320 280 L 360 280 L 400 280 L 440 280 L 480 280 L 520 280 L 560 280 L 600 280 L 640 280 L 680 280 L 720 280 L 760 280 L 800 280 L 840 280 L 880 280 L 920 280 L 960 280 L 1000 280 L 1040 280 L 1080 280 L 1120 280 L 1160 250 L 1200 280"
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth="2"
                  />

                  {/* Emailed - Pink (flat at 0) */}
                  <path
                    d="M 0 295 L 1200 295"
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth="2"
                  />

                  {/* Recovered - Red (flat at 0) */}
                  <path
                    d="M 0 298 L 1200 298"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2"
                  />
                </svg>

                {/* X-axis labels */}
                <div className="admin-abandoned-trends-x-axis">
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
                <div className="admin-abandoned-trends-label">TOTAL CARTS</div>
              </div>
            </div>

            {/* Legend */}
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
        </>
      )}
    </div>
  )
}
