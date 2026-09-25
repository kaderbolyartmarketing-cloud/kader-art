'use client'

import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { formatCurrency, formatNumber } from '@/lib/analytics/queries'
import { AnalyticsChartTimeControls } from '@/components/admin/analytics-chart-time-controls'
import { AnalyticsDataSourceNote } from '@/components/admin/analytics-data-source-note'
import { GeographyVisitsMap } from '@/components/admin/geography-visits-map'
import { AnalyticsPageHeader } from '@/components/admin/analytics/analytics-page-header'
import { AnalyticsTabs, AnalyticsTabPanel, useHashTab } from '@/components/admin/analytics/analytics-tabs'
import { AnalyticsTabBody } from '@/components/admin/analytics/analytics-tab-body'
import { AnalyticsStatGrid } from '@/components/admin/analytics/analytics-stat-grid'
import { AnalyticsPanel } from '@/components/admin/analytics/analytics-panel'
import { AnalyticsCallout } from '@/components/admin/analytics/analytics-callout'
import { AnalyticsLineChart, type LineSeries } from '@/components/admin/analytics/analytics-line-chart'
import { AnalyticsBarList } from '@/components/admin/analytics/analytics-bar-list'
import { AnalyticsDonutChart } from '@/components/admin/analytics/analytics-donut-chart'
import { AnalyticsTable, AnalyticsTableEmpty, AnalyticsShare } from '@/components/admin/analytics/analytics-table'
import { useAnalyticsResource } from '@/components/admin/analytics/use-analytics-resource'
import { useAnalyticsTimeframe } from '@/components/admin/analytics/use-analytics-timeframe'
import { chartColor, formatDateRange, formatPercent, titleCase } from '@/components/admin/analytics/format'
import type {
  GeographyResponse,
  SearchKeywordsResponse,
  TrafficOverviewResponse,
  TrafficSourceKey,
  TrafficSourcesResponse,
  VisitsPoint,
} from '@/components/admin/analytics/types'

type TabId = 'traffic' | 'traffic-sources' | 'search-keywords' | 'geography'

const TABS = [
  { id: 'traffic', label: 'Overview' },
  { id: 'traffic-sources', label: 'Sources' },
  { id: 'search-keywords', label: 'Search keywords' },
  { id: 'geography', label: 'Geography' },
] as const satisfies ReadonlyArray<{ id: TabId; label: string }>

const TAB_IDS = TABS.map((tab) => tab.id)

const SOURCE_LINES: Array<{ key: TrafficSourceKey; label: string }> = [
  { key: 'all', label: 'All sources' },
  { key: 'direct', label: 'Direct' },
  { key: 'social', label: 'Social' },
  { key: 'search', label: 'Search' },
  { key: 'email', label: 'Email' },
  { key: 'referral', label: 'Referral' },
]

const KEYWORD_LINES = 4

function toLinePoints(points: VisitsPoint[] | undefined) {
  return (points ?? []).map((p) => ({ date: p.date, value: p.visits }))
}

export default function TrafficAnalytics() {
  const [activeTab, setActiveTab] = useHashTab<TabId>(TAB_IDS, 'traffic')
  const [period, setPeriod] = useState('Last 30 Days')
  const [sourceFilter, setSourceFilter] = useState<TrafficSourceKey>('all')
  const timeframe = useAnalyticsTimeframe(period)

  const overview = useAnalyticsResource<TrafficOverviewResponse>(
    activeTab === 'traffic' ? `/api/admin/analytics/traffic?${timeframe.seriesQuery}` : null,
    'traffic data'
  )
  const sources = useAnalyticsResource<TrafficSourcesResponse>(
    activeTab === 'traffic-sources' ? `/api/admin/analytics/traffic/sources?${timeframe.seriesQuery}` : null,
    'traffic sources'
  )
  const keywords = useAnalyticsResource<SearchKeywordsResponse>(
    activeTab === 'search-keywords' ? `/api/admin/analytics/traffic/keywords?${timeframe.seriesQuery}` : null,
    'search keywords'
  )
  const geography = useAnalyticsResource<GeographyResponse>(
    activeTab === 'geography' ? `/api/admin/analytics/traffic/geography?${timeframe.rangeQuery}` : null,
    'geography data'
  )

  const timeControls = <AnalyticsChartTimeControls {...timeframe.controls} selectClassName="admin-metrics-select" />

  const sourceSeries = useMemo<LineSeries[]>(() => {
    const ts = sources.data?.timeSeries ?? {}
    const lines = sourceFilter === 'all' ? SOURCE_LINES : SOURCE_LINES.filter((line) => line.key === sourceFilter)
    // Keep each source's color stable whether or not the chart is filtered.
    return lines.map((line) => ({
      key: line.key,
      label: line.label,
      color: chartColor(SOURCE_LINES.findIndex((l) => l.key === line.key)),
      points: toLinePoints(ts[line.key]),
    }))
  }, [sources.data, sourceFilter])

  const keywordSeries = useMemo<LineSeries[]>(() => {
    if (!keywords.data) return []
    const ts = keywords.data.timeSeries ?? {}
    return keywords.data.keywordsTable.slice(0, KEYWORD_LINES).map((row, i) => ({
      key: row.keyword,
      label: row.keyword,
      color: chartColor(i),
      points: (ts[row.keyword] ?? []).map((p) => ({ date: p.date, value: p.clicks })),
    }))
  }, [keywords.data])

  return (
    <div className="admin-metrics admin-dash">
      <AnalyticsPageHeader
        eyebrow="Analytics / Traffic"
        title="Traffic"
        subtitle="Sessions, where they come from, what people search for, and where they are."
        period={period}
        onPeriodChange={setPeriod}
      />
      <AnalyticsDataSourceNote />

      <AnalyticsTabs tabs={TABS} active={activeTab} onChange={setActiveTab} idPrefix="traffic" label="Traffic reports" />

      {/* Overview ------------------------------------------------------- */}
      <AnalyticsTabPanel id="traffic" idPrefix="traffic" active={activeTab === 'traffic'}>
        <AnalyticsTabBody resource={overview} label="traffic data" skeleton={{ statCount: 4, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            return (
              <>
                <AnalyticsStatGrid
                  items={[
                    { label: 'Visits', value: formatNumber(data.stats.visits.value), change: data.stats.visits.change },
                    {
                      label: 'Unique visitors',
                      value: formatNumber(data.stats.unique_visitors.value),
                      change: data.stats.unique_visitors.change,
                    },
                    { label: 'Pageviews', value: formatNumber(data.stats.pageviews.value), change: data.stats.pageviews.change },
                    {
                      label: 'Bounce rate',
                      value: formatPercent(data.stats.bounce_rate.value, 2),
                      change: data.stats.bounce_rate.change,
                      invert: true,
                    },
                  ]}
                />

                <AnalyticsPanel
                  title="Visits"
                  meta={`${range} · ${formatNumber(data.stats.visits.value)} total`}
                  actions={timeControls}
                >
                  <AnalyticsLineChart
                    label="Visits"
                    granularity={timeframe.granularity}
                    formatValue={formatNumber}
                    series={[{ key: 'visits', label: 'Visits', points: toLinePoints(data.timeSeries) }]}
                  />
                </AnalyticsPanel>

                <div className="admin-metrics-grid">
                  <AnalyticsPanel
                    title="Top sources"
                    meta="By visits"
                    actions={
                      <button type="button" className="admin-dash-link" onClick={() => setActiveTab('traffic-sources')}>
                        View sources
                      </button>
                    }
                  >
                    <AnalyticsBarList
                      limit={5}
                      formatValue={formatNumber}
                      items={data.topSources.map((s) => ({ label: titleCase(s.source), value: s.count }))}
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel title="Devices" meta="Share of visits">
                    <AnalyticsDonutChart
                      formatValue={formatNumber}
                      totalLabel="Visits"
                      slices={data.topDevices.map((d) => ({ label: titleCase(d.device), value: d.count }))}
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel title="Browsers" meta="By visits">
                    <AnalyticsBarList
                      limit={5}
                      formatValue={formatNumber}
                      items={data.topBrowsers.map((b) => ({ label: b.browser, value: b.count }))}
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel title="Operating systems" meta="By visits">
                    <AnalyticsBarList
                      limit={5}
                      formatValue={formatNumber}
                      items={data.topOS.map((os) => ({ label: os.os, value: os.count }))}
                    />
                  </AnalyticsPanel>
                </div>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>

      {/* Sources -------------------------------------------------------- */}
      <AnalyticsTabPanel id="traffic-sources" idPrefix="traffic" active={activeTab === 'traffic-sources'}>
        <AnalyticsTabBody resource={sources} label="traffic sources" skeleton={{ statCount: 6, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const rows = data.sourcesTable.filter(
              (row) => sourceFilter === 'all' || row.source.toLowerCase() === sourceFilter
            )
            return (
              <>
                <AnalyticsStatGrid
                  dense
                  items={[
                    { label: 'Visits', value: formatNumber(data.stats.visits) },
                    { label: 'Revenue', value: formatCurrency(data.stats.revenue) },
                    { label: 'Checkouts', value: formatNumber(data.stats.checkouts) },
                    { label: 'Conversion rate', value: formatPercent(data.stats.conversion_rate, 2) },
                    { label: 'Avg. order value', value: formatCurrency(data.stats.aov) },
                    { label: 'Revenue per visit', value: formatCurrency(data.stats.rpv) },
                  ]}
                />

                <AnalyticsPanel
                  title="Visits by source"
                  meta={`${range} · ${formatNumber(data.stats.visits)} total`}
                  actions={
                    <div className="admin-metrics-card-controls">
                      <label className="admin-metrics-select-wrap">
                        <span className="sr-only">Filter by source</span>
                        <select
                          className="admin-metrics-select"
                          value={sourceFilter}
                          onChange={(e) => setSourceFilter(e.target.value as TrafficSourceKey)}
                        >
                          {SOURCE_LINES.map((line) => (
                            <option key={line.key} value={line.key}>
                              {line.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="admin-metrics-select-icon" aria-hidden />
                      </label>
                      {timeControls}
                    </div>
                  }
                >
                  <AnalyticsLineChart
                    label="Visits by source"
                    granularity={timeframe.granularity}
                    formatValue={formatNumber}
                    series={sourceSeries}
                  />
                </AnalyticsPanel>

                <AnalyticsPanel title="Sources" meta="Share of the period total in parentheses" flush>
                  <AnalyticsTable caption="Traffic sources with visits, revenue, and conversion">
                    <thead>
                      <tr>
                        <th scope="col">Source</th>
                        <th scope="col" className="is-num">Visits</th>
                        <th scope="col" className="is-num">Revenue</th>
                        <th scope="col" className="is-num">Checkouts</th>
                        <th scope="col" className="is-num">Conv. rate</th>
                        <th scope="col" className="is-num">AOV</th>
                        <th scope="col" className="is-num">RPV</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={7}>No visits from this source in the selected period.</AnalyticsTableEmpty>
                      ) : (
                        rows.map((row) => (
                          <tr key={row.source}>
                            <th scope="row">{titleCase(row.source)}</th>
                            <td className="is-num">
                              {formatNumber(row.visits)}
                              <span className="admin-metrics-table-sub">({formatPercent(row.visits_percentage)})</span>
                            </td>
                            <td className="is-num">
                              {formatCurrency(row.revenue)}
                              <span className="admin-metrics-table-sub">({formatPercent(row.revenue_percentage)})</span>
                            </td>
                            <td className="is-num">
                              {formatNumber(row.checkouts)}
                              <span className="admin-metrics-table-sub">({formatPercent(row.checkouts_percentage)})</span>
                            </td>
                            <td className="is-num">{formatPercent(row.conversion_rate)}</td>
                            <td className="is-num">{formatCurrency(row.aov)}</td>
                            <td className="is-num">{formatCurrency(row.rpv)}</td>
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

      {/* Search keywords ------------------------------------------------ */}
      <AnalyticsTabPanel id="search-keywords" idPrefix="traffic" active={activeTab === 'search-keywords'}>
        <AnalyticsTabBody resource={keywords} label="search keywords" skeleton={{ statCount: 4, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            return (
              <>
                <AnalyticsCallout>
                  Keywords are read from search-engine referrals recorded by the storefront. Impressions, click rate,
                  and position are estimates until a Search Console connection is added.
                </AnalyticsCallout>

                <AnalyticsStatGrid
                  items={[
                    { label: 'Clicks', value: formatNumber(data.stats.clicks) },
                    { label: 'Impressions', value: formatNumber(data.stats.impressions), hint: 'Estimated' },
                    { label: 'Click rate', value: formatPercent(data.stats.click_rate, 2), hint: 'Estimated' },
                    { label: 'Avg. position', value: data.stats.avg_position.toFixed(1), hint: 'Estimated' },
                  ]}
                />

                <AnalyticsPanel
                  title="Clicks by keyword"
                  meta={`${range} · top ${Math.min(KEYWORD_LINES, data.keywordsTable.length)} keywords · daily`}
                >
                  <AnalyticsLineChart
                    label="Clicks by keyword"
                    granularity="daily"
                    formatValue={formatNumber}
                    series={keywordSeries}
                    emptyText="No search clicks recorded in this range yet."
                  />
                </AnalyticsPanel>

                <AnalyticsPanel title="Keywords" meta="Landing page and share of clicks" flush>
                  <AnalyticsTable caption="Search keywords with clicks, impressions, click rate, and position">
                    <thead>
                      <tr>
                        <th scope="col">Keyword</th>
                        <th scope="col">Page</th>
                        <th scope="col" className="is-num">Clicks</th>
                        <th scope="col" className="is-num">Impressions</th>
                        <th scope="col" className="is-num">Click rate</th>
                        <th scope="col" className="is-num">Avg. position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.keywordsTable.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={6}>No search keywords recorded in this period.</AnalyticsTableEmpty>
                      ) : (
                        data.keywordsTable.map((row, i) => {
                          const share = data.stats.clicks > 0 ? (row.clicks / data.stats.clicks) * 100 : 0
                          return (
                            <tr key={`${row.keyword}-${row.page}-${i}`}>
                              <th scope="row">{row.keyword}</th>
                              <td className="admin-metrics-table-path">{row.page}</td>
                              <td className="is-num">
                                {formatNumber(row.clicks)}
                                <span className="admin-metrics-table-sub">({formatPercent(share)})</span>
                              </td>
                              <td className="is-num">{formatNumber(row.impressions)}</td>
                              <td className="is-num">{formatPercent(row.click_rate, 2)}</td>
                              <td className="is-num">{row.avg_position.toFixed(1)}</td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </AnalyticsTable>
                </AnalyticsPanel>
              </>
            )
          }}
        </AnalyticsTabBody>
      </AnalyticsTabPanel>

      {/* Geography ------------------------------------------------------ */}
      <AnalyticsTabPanel id="geography" idPrefix="traffic" active={activeTab === 'geography'}>
        <AnalyticsTabBody resource={geography} label="geography data" skeleton={{ statCount: 0, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            return (
              <>
                <AnalyticsPanel title="Visits by country" meta={`${range} · ${formatNumber(data.totalVisits)} total`}>
                  <GeographyVisitsMap countries={data.countriesTable} totalVisits={data.totalVisits} />
                </AnalyticsPanel>

                <AnalyticsPanel title="Countries" meta="Ranked by visits" flush>
                  <AnalyticsTable caption="Visits by country">
                    <thead>
                      <tr>
                        <th scope="col">Location</th>
                        <th scope="col" className="is-num">Visits</th>
                        <th scope="col" className="is-share">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.countriesTable.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={3}>No visits in this period.</AnalyticsTableEmpty>
                      ) : (
                        data.countriesTable.map((country) => (
                          <tr key={`${country.country_code}-${country.country_name}`}>
                            <th scope="row">
                              <span className="admin-metrics-flag" aria-hidden>
                                {country.flag}
                              </span>
                              {country.country_name}
                            </th>
                            <td className="is-num">{formatNumber(country.visits)}</td>
                            <td className="is-share">
                              <AnalyticsShare percent={country.percentage} />
                            </td>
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
    </div>
  )
}
