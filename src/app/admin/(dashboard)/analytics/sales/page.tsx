'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { formatCurrency, formatNumber } from '@/lib/analytics/queries'
import { AnalyticsChartTimeControls } from '@/components/admin/analytics-chart-time-controls'
import { AnalyticsDataSourceNote } from '@/components/admin/analytics-data-source-note'
import { AnalyticsPageHeader } from '@/components/admin/analytics/analytics-page-header'
import { AnalyticsTabs, AnalyticsTabPanel, useHashTab } from '@/components/admin/analytics/analytics-tabs'
import { AnalyticsTabBody } from '@/components/admin/analytics/analytics-tab-body'
import { AnalyticsStatGrid } from '@/components/admin/analytics/analytics-stat-grid'
import { AnalyticsPanel } from '@/components/admin/analytics/analytics-panel'
import { AnalyticsCallout } from '@/components/admin/analytics/analytics-callout'
import { AnalyticsLineChart, type LineSeries } from '@/components/admin/analytics/analytics-line-chart'
import { AnalyticsBarList } from '@/components/admin/analytics/analytics-bar-list'
import { AnalyticsFunnel } from '@/components/admin/analytics/analytics-funnel'
import { AnalyticsTable, AnalyticsTableEmpty } from '@/components/admin/analytics/analytics-table'
import { useAnalyticsResource } from '@/components/admin/analytics/use-analytics-resource'
import { useAnalyticsTimeframe } from '@/components/admin/analytics/use-analytics-timeframe'
import { formatCurrencyCompact, formatDateRange, formatPercent, titleCase } from '@/components/admin/analytics/format'
import type {
  AbandonedCartResponse,
  PurchaseFunnelResponse,
  SalesOverviewResponse,
  SalesProductsResponse,
} from '@/components/admin/analytics/types'

type TabId = 'sales' | 'sales-by-product' | 'purchase-funnel' | 'abandoned-cart'

const TABS = [
  { id: 'sales', label: 'Overview' },
  { id: 'sales-by-product', label: 'By product' },
  { id: 'purchase-funnel', label: 'Purchase funnel' },
  { id: 'abandoned-cart', label: 'Abandoned carts' },
] as const satisfies ReadonlyArray<{ id: TabId; label: string }>

const TAB_IDS = TABS.map((tab) => tab.id)

const FUNNEL_SERIES = [
  { key: 'visits', label: 'Visits' },
  { key: 'product_view', label: 'Viewed product' },
  { key: 'add_to_cart', label: 'Added to cart' },
  { key: 'purchase', label: 'Purchased' },
] as const

const ABANDONED_SERIES = [
  { key: 'carts', label: 'Carts' },
  { key: 'abandoned', label: 'Abandoned' },
  { key: 'recoverable', label: 'Recoverable' },
  { key: 'emailed', label: 'Emailed' },
  { key: 'recovered', label: 'Recovered' },
] as const

function seriesFrom<K extends string>(
  rows: Array<{ date: string } & Partial<Record<K, number>>>,
  defs: ReadonlyArray<{ key: K; label: string }>
): LineSeries[] {
  return defs.map((def) => ({
    key: def.key,
    label: def.label,
    points: rows.map((row) => ({ date: row.date, value: row[def.key] ?? 0 })),
  }))
}

export default function SalesAnalytics() {
  const [activeTab, setActiveTab] = useHashTab<TabId>(TAB_IDS, 'sales')
  const [period, setPeriod] = useState('Last 30 Days')
  const [productQuery, setProductQuery] = useState('')
  const timeframe = useAnalyticsTimeframe(period)

  const overview = useAnalyticsResource<SalesOverviewResponse>(
    activeTab === 'sales' ? `/api/admin/analytics/sales?${timeframe.seriesQuery}` : null,
    'sales data'
  )
  const products = useAnalyticsResource<SalesProductsResponse>(
    activeTab === 'sales-by-product' ? `/api/admin/analytics/sales/products?${timeframe.rangeQuery}` : null,
    'product sales'
  )
  const funnel = useAnalyticsResource<PurchaseFunnelResponse>(
    activeTab === 'purchase-funnel' ? `/api/admin/analytics/sales/funnel?${timeframe.seriesQuery}` : null,
    'funnel data'
  )
  const abandoned = useAnalyticsResource<AbandonedCartResponse>(
    activeTab === 'abandoned-cart' ? `/api/admin/analytics/sales/abandoned?${timeframe.seriesQuery}` : null,
    'abandoned cart data'
  )

  const timeControls = <AnalyticsChartTimeControls {...timeframe.controls} selectClassName="admin-metrics-select" />

  const filteredProducts = useMemo(() => {
    const rows = products.data?.productsTable ?? []
    const q = productQuery.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) => row.name.toLowerCase().includes(q) || row.channel.toLowerCase().includes(q))
  }, [products.data, productQuery])

  return (
    <div className="admin-metrics admin-dash">
      <AnalyticsPageHeader
        eyebrow="Analytics / Sales"
        title="Sales"
        subtitle="Revenue, what sells, and where shoppers drop out of the purchase path."
        period={period}
        onPeriodChange={setPeriod}
      />
      <AnalyticsDataSourceNote />

      <AnalyticsTabs tabs={TABS} active={activeTab} onChange={setActiveTab} idPrefix="sales" label="Sales reports" />

      {/* Overview ------------------------------------------------------- */}
      <AnalyticsTabPanel id="sales" idPrefix="sales" active={activeTab === 'sales'}>
        <AnalyticsTabBody resource={overview} label="sales data" skeleton={{ statCount: 7, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const revenue = data.stats.revenue.value
            return (
              <>
                <AnalyticsStatGrid
                  dense
                  items={[
                    { label: 'Revenue', value: formatCurrency(revenue), change: data.stats.revenue.change },
                    { label: 'Orders', value: formatNumber(data.stats.orders.value), change: data.stats.orders.change },
                    { label: 'Units sold', value: formatNumber(data.stats.units_sold.value), change: data.stats.units_sold.change },
                    { label: 'Checkouts', value: formatNumber(data.stats.checkouts.value), change: data.stats.checkouts.change },
                    {
                      label: 'Conversion rate',
                      value: formatPercent(data.stats.conversion_rate.value, 2),
                      change: data.stats.conversion_rate.change,
                    },
                    { label: 'Avg. order value', value: formatCurrency(data.stats.aov.value), change: data.stats.aov.change },
                    { label: 'Revenue per visit', value: formatCurrency(data.stats.rpv.value), change: data.stats.rpv.change },
                  ]}
                />

                <AnalyticsPanel title="Revenue" meta={`${range} · ${formatCurrency(revenue)} total`} actions={timeControls}>
                  <AnalyticsLineChart
                    label="Revenue"
                    granularity={timeframe.granularity}
                    formatValue={formatCurrency}
                    formatTick={formatCurrencyCompact}
                    series={[
                      { key: 'revenue', label: 'Revenue', points: data.timeSeries.map((p) => ({ date: p.date, value: p.revenue })) },
                    ]}
                  />
                </AnalyticsPanel>

                <div className="admin-metrics-grid is-3">
                  <AnalyticsPanel
                    title="Top sources"
                    meta="By revenue"
                    actions={
                      <Link href="/admin/analytics/traffic#traffic-sources" className="admin-dash-link">
                        Traffic sources
                      </Link>
                    }
                  >
                    <AnalyticsBarList
                      limit={5}
                      formatValue={formatCurrency}
                      items={data.topSources.map((s) => ({ label: titleCase(s.source), value: s.revenue }))}
                      emptyText="No attributed revenue in this range yet."
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel title="Devices" meta="By revenue">
                    <AnalyticsBarList
                      limit={5}
                      formatValue={formatCurrency}
                      items={data.topDevices.map((d) => ({ label: titleCase(d.device), value: d.revenue }))}
                      emptyText="No attributed revenue in this range yet."
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel
                    title="Top products"
                    meta="By revenue"
                    actions={
                      <button type="button" className="admin-dash-link" onClick={() => setActiveTab('sales-by-product')}>
                        View products
                      </button>
                    }
                  >
                    <AnalyticsBarList
                      limit={6}
                      formatValue={formatCurrency}
                      items={data.topProducts.map((p) => ({ label: p.name, value: p.revenue }))}
                      emptyText="No product sales in this range yet."
                    />
                  </AnalyticsPanel>
                </div>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>

      {/* By product ----------------------------------------------------- */}
      <AnalyticsTabPanel id="sales-by-product" idPrefix="sales" active={activeTab === 'sales-by-product'}>
        <AnalyticsTabBody resource={products} label="product sales" skeleton={{ statCount: 0, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            return (
              <>
                <AnalyticsPanel title="Top products by revenue" meta={range}>
                  <AnalyticsBarList
                    formatValue={formatCurrency}
                    items={data.topProductsChart.map((bar) => ({ label: bar.label, value: bar.value }))}
                    emptyText="No product sales in this period."
                  />
                </AnalyticsPanel>

                <AnalyticsPanel
                  title="Products"
                  meta={`${filteredProducts.length} of ${data.productsTable.length} products`}
                  flush
                  actions={
                    <label className="admin-metrics-search">
                      <Search className="admin-dash-icon-16" aria-hidden />
                      <span className="sr-only">Search products</span>
                      <input
                        type="search"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Search by name or channel"
                      />
                    </label>
                  }
                >
                  <AnalyticsTable caption="Product sales with revenue, units, orders, views, and conversion">
                    <thead>
                      <tr>
                        <th scope="col">Product</th>
                        <th scope="col">Channel</th>
                        <th scope="col" className="is-num">Revenue</th>
                        <th scope="col" className="is-num">Units</th>
                        <th scope="col" className="is-num">Orders</th>
                        <th scope="col" className="is-num">Views</th>
                        <th scope="col" className="is-num">Conv. rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={7}>
                          {data.productsTable.length === 0
                            ? 'No product sales in this period.'
                            : `No products match “${productQuery.trim()}”.`}
                        </AnalyticsTableEmpty>
                      ) : (
                        filteredProducts.map((row) => (
                          <tr key={row.id}>
                            <th scope="row">{row.name}</th>
                            <td>{row.channel}</td>
                            <td className="is-num">{formatCurrency(row.revenue)}</td>
                            <td className="is-num">{formatNumber(row.units_sold)}</td>
                            <td className="is-num">{formatNumber(row.orders)}</td>
                            <td className="is-num">{formatNumber(row.views)}</td>
                            <td className="is-num">{formatPercent(row.conversion_rate, 2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </AnalyticsTable>
                </AnalyticsPanel>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>

      {/* Purchase funnel ------------------------------------------------ */}
      <AnalyticsTabPanel id="purchase-funnel" idPrefix="sales" active={activeTab === 'purchase-funnel'}>
        <AnalyticsTabBody resource={funnel} label="funnel data" skeleton={{ statCount: 0, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const stages = [data.funnel.visits, data.funnel.viewed_product, data.funnel.added_to_cart, data.funnel.purchased]
            return (
              <>
                <AnalyticsPanel
                  title="Purchase funnel"
                  meta={range}
                  description="Each stage counts sessions that reached it; purchases come from paid orders."
                >
                  <AnalyticsFunnel stages={stages} />
                </AnalyticsPanel>

                <AnalyticsPanel
                  title="Funnel trends"
                  meta={`${range} · ${timeframe.granularity} counts on a shared scale`}
                  actions={timeControls}
                >
                  <AnalyticsLineChart
                    label="Funnel stage events"
                    granularity={timeframe.granularity}
                    formatValue={formatNumber}
                    series={seriesFrom(data.timeSeries, FUNNEL_SERIES)}
                  />
                </AnalyticsPanel>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>

      {/* Abandoned carts ------------------------------------------------ */}
      <AnalyticsTabPanel id="abandoned-cart" idPrefix="sales" active={activeTab === 'abandoned-cart'}>
        <AnalyticsTabBody resource={abandoned} label="abandoned cart data" skeleton={{ statCount: 0, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const stages = [
              data.funnel.carts,
              data.funnel.abandoned,
              data.funnel.recoverable,
              data.funnel.emailed,
              data.funnel.recovered,
            ]
            const abandonRate = data.funnel.carts.value > 0 ? (data.funnel.abandoned.value / data.funnel.carts.value) * 100 : 0
            return (
              <>
                <AnalyticsCallout>
                  {data.funnel.carts.value > 0 ? (
                    <>
                      <strong>{Math.round(abandonRate)}%</strong> of carts were abandoned in this period. The industry
                      average is around 70%.
                    </>
                  ) : (
                    <>No carts were started in this period. The industry-average abandonment rate is around 70%.</>
                  )}
                </AnalyticsCallout>

                <AnalyticsPanel
                  title="Abandoned cart funnel"
                  meta={range}
                  description="Recoverable carts have an email address; emailed carts received a reminder; recovered carts went on to pay."
                >
                  <AnalyticsFunnel stages={stages} />
                </AnalyticsPanel>

                <AnalyticsPanel title="Abandonment trends" meta={`${range} · daily counts on a shared scale`} actions={
                  <AnalyticsChartTimeControls
                    {...timeframe.controls}
                    selectClassName="admin-metrics-select"
                    showSeriesBucket={false}
                  />
                }>
                  <AnalyticsLineChart
                    label="Abandoned cart events"
                    granularity="daily"
                    formatValue={formatNumber}
                    series={seriesFrom(data.timeSeries, ABANDONED_SERIES)}
                  />
                </AnalyticsPanel>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>
    </div>
  )
}
