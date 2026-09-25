'use client'

import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { formatDuration, formatNumber } from '@/lib/analytics/queries'
import { AnalyticsDataSourceNote } from '@/components/admin/analytics-data-source-note'
import { AnalyticsPageHeader } from '@/components/admin/analytics/analytics-page-header'
import { AnalyticsTabs, AnalyticsTabPanel, useHashTab } from '@/components/admin/analytics/analytics-tabs'
import { AnalyticsTabBody } from '@/components/admin/analytics/analytics-tab-body'
import { AnalyticsStatGrid } from '@/components/admin/analytics/analytics-stat-grid'
import { AnalyticsPanel } from '@/components/admin/analytics/analytics-panel'
import { AnalyticsBarList } from '@/components/admin/analytics/analytics-bar-list'
import { AnalyticsTable, AnalyticsTableEmpty } from '@/components/admin/analytics/analytics-table'
import { useAnalyticsResource } from '@/components/admin/analytics/use-analytics-resource'
import { formatDateRange, formatPercent } from '@/components/admin/analytics/format'
import type { EngagementResponse } from '@/components/admin/analytics/types'

type TabId = 'site-content' | 'interactions'

const TABS = [
  { id: 'site-content', label: 'Site content' },
  { id: 'interactions', label: 'Forms & buttons' },
] as const satisfies ReadonlyArray<{ id: TabId; label: string }>

const TAB_IDS = TABS.map((tab) => tab.id)

export default function EngagementAnalytics() {
  const [activeTab, setActiveTab] = useHashTab<TabId>(TAB_IDS, 'site-content')
  const [period, setPeriod] = useState('Last 30 Days')

  // One endpoint feeds both tabs, so it loads regardless of the active tab.
  const engagement = useAnalyticsResource<EngagementResponse>(
    `/api/admin/analytics/engagement?period=${encodeURIComponent(period)}`,
    'engagement data'
  )

  return (
    <div className="admin-metrics admin-dash">
      <AnalyticsPageHeader
        eyebrow="Analytics / Engagement"
        title="Engagement"
        subtitle="How long people stay, which pages hold attention, and what they interact with."
        period={period}
        onPeriodChange={setPeriod}
      />
      <AnalyticsDataSourceNote />

      <AnalyticsTabs
        tabs={TABS}
        active={activeTab}
        onChange={setActiveTab}
        idPrefix="engagement"
        label="Engagement reports"
      />

      {/* Site content --------------------------------------------------- */}
      <AnalyticsTabPanel id="site-content" idPrefix="engagement" active={activeTab === 'site-content'}>
        <AnalyticsTabBody resource={engagement} label="engagement data" skeleton={{ statCount: 4, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const measured = data.pageAverages.time_on_page_source === 'measured'
            return (
              <>
                <AnalyticsStatGrid
                  items={[
                    { label: 'Pageviews', value: formatNumber(data.totalPageviews), hint: range },
                    {
                      label: 'Avg. time on page',
                      value: formatDuration(Math.round(data.pageAverages.time_on_page)),
                      hint: measured ? 'From measured time_on_page events' : 'From session duration',
                    },
                    {
                      label: 'Avg. bounce rate',
                      value: formatPercent(data.pageAverages.bounce_rate, 2),
                      hint: 'Across pages with at least one view',
                    },
                    {
                      label: 'Avg. exit rate',
                      value: formatPercent(data.pageAverages.exit_rate, 2),
                      hint: 'Across pages with at least one view',
                    },
                  ]}
                />

                <AnalyticsPanel title="Top pages" meta={`${range} · ${formatNumber(data.totalPageviews)} pageviews`}>
                  <AnalyticsBarList
                    formatValue={formatNumber}
                    items={data.topPagesChart.map((page) => ({ label: page.label, detail: page.path, value: page.value }))}
                    emptyText="No pageviews recorded in this period yet."
                  />
                </AnalyticsPanel>

                <AnalyticsPanel title="All pages with views" meta="Sorted by views" flush>
                  <AnalyticsTable caption="Pages with views, time on page, bounce rate, and exit rate">
                    <thead>
                      <tr>
                        <th scope="col">Page</th>
                        <th scope="col" className="is-num">Views</th>
                        <th scope="col" className="is-num">Time on page</th>
                        <th scope="col" className="is-num">Bounce rate</th>
                        <th scope="col" className="is-num">Exit rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pagesTable.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={5}>No pageviews recorded in this period yet.</AnalyticsTableEmpty>
                      ) : (
                        data.pagesTable.map((page, i) => (
                          <tr key={`${page.path}-${i}`}>
                            <th scope="row">
                              <a
                                href={page.path}
                                target="_blank"
                                rel="noreferrer"
                                className="admin-metrics-page-link"
                                title={`Open ${page.path} in a new tab`}
                              >
                                <span className="admin-metrics-page-title">{page.title || page.path}</span>
                                <ExternalLink className="admin-dash-icon-14" aria-hidden />
                              </a>
                              <span className="admin-metrics-table-path">{page.path}</span>
                            </th>
                            <td className="is-num">{formatNumber(page.views)}</td>
                            <td className="is-num">{formatDuration(page.time_on_page)}</td>
                            <td className="is-num">{formatPercent(page.bounce_rate, 2)}</td>
                            <td className="is-num">{formatPercent(page.exit_rate, 2)}</td>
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

      {/* Forms & buttons ------------------------------------------------ */}
      <AnalyticsTabPanel id="interactions" idPrefix="engagement" active={activeTab === 'interactions'}>
        <AnalyticsTabBody resource={engagement} label="engagement data" skeleton={{ statCount: 3, chartRows: 2 }}>
          {(data) => {
            const range = formatDateRange(data.dateRange.start, data.dateRange.end)
            const totals = data.interactionTotals ?? {}
            const scroll = data.scrollDepthSummary ?? []
            const forms = data.formConversions ?? []
            const buttons = data.buttonClicks ?? []
            return (
              <>
                <AnalyticsStatGrid
                  items={[
                    { label: 'Form submits', value: formatNumber(totals.form_submits ?? 0), hint: range },
                    { label: 'Tracked button clicks', value: formatNumber(totals.button_clicks ?? 0), hint: range },
                    {
                      label: 'Scroll milestones',
                      value: formatNumber(totals.scroll_milestones ?? 0),
                      hint: 'Fired at 25%, 50%, 75%, and 100% of page height',
                    },
                  ]}
                />

                <details className="admin-dash-card admin-metrics-details">
                  <summary>How these interactions are tracked</summary>
                  <div className="admin-metrics-details-body">
                    <p>
                      Form and button metrics come from <code>form_submit</code> and <code>button_click</code> events;
                      scroll milestones come from <code>scroll_depth</code>.
                    </p>
                    <p>
                      To count clicks on any storefront element, add <code>data-analytics-button=&quot;your-id&quot;</code>{' '}
                      to it. The id appears in the Buttons table below.
                    </p>
                  </div>
                </details>

                <div className="admin-metrics-grid">
                  <AnalyticsPanel title="Scroll depth" meta="Events reaching each milestone">
                    <AnalyticsBarList
                      formatValue={formatNumber}
                      items={scroll.map((row) => ({ label: `${row.depth_percent}% of page`, value: row.count }))}
                      emptyText="No scroll milestones recorded in this period yet."
                    />
                  </AnalyticsPanel>

                  <AnalyticsPanel title="Forms" meta="Submissions by form" flush>
                    <AnalyticsTable caption="Form submissions by form name">
                      <thead>
                        <tr>
                          <th scope="col">Form</th>
                          <th scope="col" className="is-num">Submits</th>
                          <th scope="col">Last page</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forms.length === 0 ? (
                          <AnalyticsTableEmpty colSpan={3}>No form submissions in this period yet.</AnalyticsTableEmpty>
                        ) : (
                          forms.map((form) => (
                            <tr key={form.form_name}>
                              <th scope="row">{form.form_name}</th>
                              <td className="is-num">{formatNumber(form.count)}</td>
                              <td className="admin-metrics-table-path">{form.last_page_path}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </AnalyticsTable>
                  </AnalyticsPanel>
                </div>

                <AnalyticsPanel title="Buttons" meta="Clicks on elements with a data-analytics-button id" flush>
                  <AnalyticsTable caption="Tracked button clicks">
                    <thead>
                      <tr>
                        <th scope="col">Button id</th>
                        <th scope="col" className="is-num">Clicks</th>
                        <th scope="col">Label</th>
                        <th scope="col">Last page</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buttons.length === 0 ? (
                        <AnalyticsTableEmpty colSpan={4}>
                          No tracked button clicks yet. Add <code>data-analytics-button</code> to storefront elements to
                          start counting.
                        </AnalyticsTableEmpty>
                      ) : (
                        buttons.map((button) => (
                          <tr key={button.button_id}>
                            <th scope="row">
                              <code className="admin-metrics-code">{button.button_id}</code>
                            </th>
                            <td className="is-num">{formatNumber(button.count)}</td>
                            <td>{button.label || <span className="admin-metrics-table-muted">—</span>}</td>
                            <td className="admin-metrics-table-path">{button.last_page_path}</td>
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
