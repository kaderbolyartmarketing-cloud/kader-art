'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

const tabs = [
  { id: 'site-content', name: 'Site Content' },
  { id: 'activity-log', name: 'Activity Log' },
  { id: 'form-button', name: 'Form & Button Conversions' },
  { id: 'site-search', name: 'Site Search Keywords' },
  { id: 'rss-subscribers', name: 'RSS Subscribers' },
]

const pageData = [
  { name: 'Home', path: '/', views: 1420, timeOnPage: '00:01:47', bounceRate: '95.77%', exitRate: '93.17%' },
  { name: 'Shop', path: '/shop', views: 1290, timeOnPage: '00:02:15', bounceRate: '45.23%', exitRate: '42.11%' },
  { name: 'In the Shade (Original...', path: '/product/shade', views: 1142, timeOnPage: '00:03:22', bounceRate: '35.67%', exitRate: '28.45%' },
  { name: 'Shop', path: '/shop/category', views: 311, timeOnPage: '00:01:58', bounceRate: '52.41%', exitRate: '48.23%' },
  { name: 'Shop', path: '/shop/items', views: 214, timeOnPage: '00:02:08', bounceRate: '48.92%', exitRate: '45.67%' },
  { name: 'Homme & Femme...', path: '/product/homme-femme', views: 180, timeOnPage: '00:02:45', bounceRate: '38.54%', exitRate: '35.12%' },
  { name: 'About', path: '/about', views: 113, timeOnPage: '00:01:32', bounceRate: '65.23%', exitRate: '62.89%' },
  { name: 'Migration printed in...', path: '/product/migration', views: 111, timeOnPage: '00:03:05', bounceRate: '32.18%', exitRate: '29.45%' },
]

export default function EngagementAnalytics() {
  const [activeTab, setActiveTab] = useState('site-content')
  const [showInfoCard, setShowInfoCard] = useState(true)

  return (
    <div className="admin-engagement">
      {/* Header */}
      <div className="admin-engagement-header">
        <h1 className="admin-engagement-title">Engagement</h1>
        <div className="admin-engagement-header-right">
          <select className="admin-filter-select">
            <option>Last 30 Days</option>
            <option>Last 7 days</option>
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

        {/* Page Averages */}
        <div className="admin-engagement-averages">
          <h3 className="admin-engagement-averages-title">Your Page Averages</h3>
          <p className="admin-engagement-averages-subtitle">
            We take the average of all your pages with at least one view. This is an indicator of your overall site performance.
          </p>
          <div className="admin-engagement-averages-grid">
            <div className="admin-engagement-average-item">
              <div className="admin-engagement-average-label">Time on Page</div>
              <div className="admin-engagement-average-value">62s</div>
            </div>
            <div className="admin-engagement-average-item">
              <div className="admin-engagement-average-label">Bounce Rate</div>
              <div className="admin-engagement-average-value">94.67%</div>
            </div>
            <div className="admin-engagement-average-item">
              <div className="admin-engagement-average-label">Exit Rate</div>
              <div className="admin-engagement-average-value">79.18%</div>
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
            Oct 5 - Nov 3, 2025 • 68% of 7,027 Pageviews <span className="admin-engagement-chart-change">+37% mo/mo</span>
          </div>
          
          <div className="admin-engagement-bar-chart">
            <div className="admin-engagement-bar-chart-y-axis">
              <span>1.5K</span>
              <span>1K</span>
              <span>500</span>
              <span>0</span>
            </div>
            <div className="admin-engagement-bar-chart-bars">
              {[
                { label: 'Home', value: 1420, height: 95 },
                { label: 'Shop', value: 1290, height: 86 },
                { label: 'In the Shade (Original...', value: 1142, height: 76 },
                { label: 'Shop', value: 311, height: 21 },
                { label: 'Shop', value: 214, height: 14 },
                { label: 'Homme & Femme...', value: 180, height: 12 },
                { label: 'About', value: 113, height: 8 },
                { label: 'Migration printed in...', value: 111, height: 7 },
              ].map((bar, i) => (
                <div key={i} className="admin-engagement-bar-item">
                  <div className="admin-engagement-bar-wrapper">
                    <div 
                      className="admin-engagement-bar" 
                      style={{ height: `${bar.height}%` }}
                    ></div>
                  </div>
                  <div className="admin-engagement-bar-label">{bar.label}</div>
                  <div className="admin-engagement-bar-value">{bar.value}</div>
                </div>
              ))}
            </div>
            <div className="admin-engagement-bar-chart-x-label">PAGE</div>
          </div>
        </div>

        {/* All Pages Table */}
        <div className="admin-engagement-table-section">
          <div className="admin-engagement-table-header">
            <h3 className="admin-engagement-table-title">All Pages with Views</h3>
          </div>
          <div className="admin-engagement-table-meta">
            Oct 5 - Nov 3, 2025 • 7,027 Total <span className="admin-engagement-chart-change">+37% mo/mo</span>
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
                {pageData.map((page, i) => (
                  <tr key={i}>
                    <td className="admin-engagement-table-page">
                      <span>{page.name}</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M7 17L17 7M17 7H7M17 7v10"/>
                      </svg>
                      <div className="admin-engagement-table-path">{page.path}</div>
                    </td>
                    <td className="text-right">{page.views.toLocaleString()}</td>
                    <td className="text-right">{page.timeOnPage}</td>
                    <td className="text-right">{page.bounceRate}</td>
                    <td className="text-right">{page.exitRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

