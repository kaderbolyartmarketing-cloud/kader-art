'use client'

import { useState } from 'react'

const tabs = [
  { id: 'traffic', name: 'Traffic' },
  { id: 'traffic-sources', name: 'Traffic Sources' },
  { id: 'search-keywords', name: 'Search Keywords' },
  { id: 'geography', name: 'Geography' },
]

export default function TrafficAnalytics() {
  const [activeTab, setActiveTab] = useState('traffic')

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
          <select className="admin-filter-select">
            <option>Last 30 Days</option>
            <option>Last 7 days</option>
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
          {/* Stats Cards */}
          <div className="admin-traffic-stats-grid">
            <div className="admin-traffic-stat-card">
              <div className="admin-traffic-stat-label">VISITS</div>
              <div className="admin-traffic-stat-value">8.1K</div>
              <div className="admin-traffic-stat-change positive">+78% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card">
              <div className="admin-traffic-stat-label">BOUNCE RATE</div>
              <div className="admin-traffic-stat-value">94.67%</div>
              <div className="admin-traffic-stat-change positive">+4% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card">
              <div className="admin-traffic-stat-label">UNIQUE VISITORS</div>
              <div className="admin-traffic-stat-value">8K</div>
              <div className="admin-traffic-stat-change positive">+81% mo/mo</div>
            </div>

            <div className="admin-traffic-stat-card">
              <div className="admin-traffic-stat-label">PAGEVIEWS</div>
              <div className="admin-traffic-stat-value">7K</div>
              <div className="admin-traffic-stat-change positive">+37% mo/mo</div>
            </div>
          </div>

      {/* Visits Line Chart */}
      <div className="admin-traffic-chart-section">
        <div className="admin-traffic-chart-header">
          <div>
            <h3 className="admin-traffic-chart-title">Visits</h3>
            <div className="admin-traffic-chart-meta">
              Oct 5 - Nov 3, 2025 • 8,122 Total <span className="admin-traffic-chart-change">+78% mo/mo</span>
            </div>
          </div>
          <select className="admin-traffic-chart-select">
            <option>Daily</option>
            <option>Weekly</option>
            <option>Monthly</option>
          </select>
        </div>

        <div className="admin-traffic-line-chart">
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
              
              {/* Line path */}
              <path
                d="M 20 240 L 60 180 L 100 200 L 140 210 L 180 190 L 220 230 L 260 270 L 300 240 L 340 210 L 380 180 L 420 200 L 460 230 L 500 210 L 540 160 L 580 100 L 620 100 L 660 110 L 700 220 L 740 230 L 780 240 L 820 60 L 860 50 L 900 70 L 940 120 L 980 130 L 1020 100 L 1060 150 L 1100 170 L 1140 200 L 1180 230 L 1200 270"
                fill="none"
                stroke="#1f2937"
                strokeWidth="2"
              />
              
              {/* Data points */}
              {[
                { x: 20, y: 240 }, { x: 60, y: 180 }, { x: 100, y: 200 }, { x: 140, y: 210 },
                { x: 180, y: 190 }, { x: 220, y: 230 }, { x: 260, y: 270 }, { x: 300, y: 240 },
                { x: 340, y: 210 }, { x: 380, y: 180 }, { x: 420, y: 200 }, { x: 460, y: 230 },
                { x: 500, y: 210 }, { x: 540, y: 160 }, { x: 580, y: 100 }, { x: 620, y: 100 },
                { x: 660, y: 110 }, { x: 700, y: 220 }, { x: 740, y: 230 }, { x: 780, y: 240 },
                { x: 820, y: 60 }, { x: 860, y: 50 }, { x: 900, y: 70 }, { x: 940, y: 120 },
                { x: 980, y: 130 }, { x: 1020, y: 100 }, { x: 1060, y: 150 }, { x: 1100, y: 170 },
                { x: 1140, y: 200 }, { x: 1180, y: 230 }
              ].map((point, i) => (
                <circle
                  key={i}
                  cx={point.x}
                  cy={point.y}
                  r="4"
                  fill="white"
                  stroke="#1f2937"
                  strokeWidth="2"
                />
              ))}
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
      </div>

      {/* Bottom Grid */}
      <div className="admin-traffic-bottom-grid">
        {/* Top Sources by Visits */}
        <div className="admin-traffic-card">
          <div className="admin-traffic-card-header">
            <h3 className="admin-traffic-card-title">Top Sources by Visits</h3>
            <button className="admin-traffic-view-link">VIEW SOURCES</button>
          </div>
          <div className="admin-traffic-bar-chart">
            <div className="admin-traffic-bar-chart-y-axis">
              <span>6K</span>
              <span>4K</span>
              <span>2K</span>
              <span>0</span>
            </div>
            <div className="admin-traffic-bar-chart-bars">
              {[
                { label: 'Direct', value: '5,455', height: 95 },
                { label: 'Facebook', value: '1,822', height: 30 },
                { label: 'Google', value: '424', height: 7 },
                { label: 'Instagram', value: '184', height: 3 },
                { label: 'Others', value: '8+', height: 2 },
              ].map((bar, i) => (
                <div key={i} className="admin-traffic-bar-group">
                  <div className="admin-traffic-bar-wrapper">
                    <div 
                      className="admin-traffic-bar" 
                      style={{ height: `${bar.height}%` }}
                    ></div>
                  </div>
                  <div className="admin-traffic-bar-label">{bar.label}</div>
                  <div className="admin-traffic-bar-value">{bar.value}</div>
                </div>
              ))}
            </div>
            <div className="admin-traffic-bar-chart-x-label">TOP SOURCES</div>
          </div>
        </div>

        {/* Top Devices by Visits */}
        <div className="admin-traffic-card">
          <div className="admin-traffic-card-header">
            <h3 className="admin-traffic-card-title">Top Devices by Visits</h3>
          </div>
          <div className="admin-traffic-donut-section">
            <div className="admin-traffic-donut-chart">
              <svg viewBox="0 0 200 200" className="admin-donut-svg">
                {/* Mobile - Blue (55%) */}
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="40"
                  strokeDasharray="275.5 502"
                  strokeDashoffset="0"
                  transform="rotate(-90 100 100)"
                />
                {/* Desktop - Orange (40%) */}
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="40"
                  strokeDasharray="200.8 502"
                  strokeDashoffset="-275.5"
                  transform="rotate(-90 100 100)"
                />
                {/* Tablet - Teal (4%) */}
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#14b8a6"
                  strokeWidth="40"
                  strokeDasharray="20 502"
                  strokeDashoffset="-476.3"
                  transform="rotate(-90 100 100)"
                />
                {/* Unknown - Pink (1%) */}
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="40"
                  strokeDasharray="5.7 502"
                  strokeDashoffset="-496.3"
                  transform="rotate(-90 100 100)"
                />
                <text x="100" y="95" textAnchor="middle" fontSize="32" fontWeight="700" fill="#1f2937">8,123</text>
                <text x="100" y="115" textAnchor="middle" fontSize="14" fill="#6b7280">Total</text>
              </svg>
            </div>
            <div className="admin-traffic-donut-legend">
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-dot" style={{ background: '#3b82f6' }}></div>
                <span>Mobile</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-dot" style={{ background: '#f97316' }}></div>
                <span>Desktop</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-dot" style={{ background: '#14b8a6' }}></div>
                <span>Tablet</span>
              </div>
              <div className="admin-traffic-legend-item">
                <div className="admin-traffic-legend-dot" style={{ background: '#ec4899' }}></div>
                <span>Unknown</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Browsers by Visits */}
        <div className="admin-traffic-card">
          <div className="admin-traffic-card-header">
            <h3 className="admin-traffic-card-title">Top Browsers by Visits</h3>
          </div>
          <div className="admin-traffic-bar-chart">
            <div className="admin-traffic-bar-chart-y-axis">
              <span>3K</span>
              <span>2K</span>
              <span>1K</span>
              <span>0</span>
            </div>
            <div className="admin-traffic-bar-chart-bars">
              {[
                { label: 'Facebook...', value: '2,788', height: 93 },
                { label: 'Chrome', value: '1,690', height: 56 },
                { label: 'Mobile...', value: '1,365', height: 45 },
                { label: 'Instagram...', value: '1,078', height: 36 },
                { label: 'Others', value: '1,384', height: 46 },
              ].map((bar, i) => (
                <div key={i} className="admin-traffic-bar-group">
                  <div className="admin-traffic-bar-wrapper">
                    <div 
                      className="admin-traffic-bar" 
                      style={{ height: `${bar.height}%` }}
                    ></div>
                  </div>
                  <div className="admin-traffic-bar-label">{bar.label}</div>
                  <div className="admin-traffic-bar-value">{bar.value}</div>
                </div>
              ))}
            </div>
            <div className="admin-traffic-bar-chart-x-label">TOP BROWSERS</div>
          </div>
        </div>

        {/* Top Operating Systems by Visits */}
        <div className="admin-traffic-card">
          <div className="admin-traffic-card-header">
            <h3 className="admin-traffic-card-title">Top Operating Systems by Visits</h3>
          </div>
          <div className="admin-traffic-bar-chart">
            <div className="admin-traffic-bar-chart-y-axis">
              <span>4K</span>
              <span>3K</span>
              <span>2K</span>
              <span>1K</span>
              <span>0</span>
            </div>
            <div className="admin-traffic-bar-chart-bars">
              {[
                { label: 'iOS', value: '3,769', height: 94 },
                { label: 'Android', value: '1,802', height: 45 },
                { label: 'Windows', value: '1,033', height: 26 },
                { label: 'macOS', value: '1,023', height: 25 },
                { label: 'Others', value: '420', height: 10 },
              ].map((bar, i) => (
                <div key={i} className="admin-traffic-bar-group">
                  <div className="admin-traffic-bar-wrapper">
                    <div 
                      className="admin-traffic-bar" 
                      style={{ height: `${bar.height}%` }}
                    ></div>
                  </div>
                  <div className="admin-traffic-bar-label">{bar.label}</div>
                  <div className="admin-traffic-bar-value">{bar.value}</div>
                </div>
              ))}
            </div>
            <div className="admin-traffic-bar-chart-x-label">TOP OPERATING SYSTEMS</div>
          </div>
        </div>
      </div>
        </>
      )}

      {/* Traffic Sources Tab Content */}
      {activeTab === 'traffic-sources' && (
        <>
          {/* Stats Cards for Traffic Sources */}
          <div className="admin-traffic-sources-stats">
            <div className="admin-traffic-stat-card-compact">
              <div className="admin-traffic-stat-label">VISITS</div>
              <div className="admin-traffic-stat-value">8.1K</div>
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

      {/* Search Keywords Tab Content */}
      {activeTab === 'search-keywords' && (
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

      {/* Geography Tab Content */}
      {activeTab === 'geography' && (
        <>
          {/* Visits by Country Section */}
          <div className="admin-geography-section">
            <div className="admin-geography-header">
              <h3 className="admin-geography-title">Visits by Country</h3>
              <div className="admin-geography-meta">
                Oct 5 - Nov 3, 2025 • 8,106 Total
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
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇺🇸</span>
                      United States
                    </td>
                    <td className="text-right">
                      <div>5,035 <span className="admin-traffic-percentage">(62.1%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇫🇷</span>
                      France
                    </td>
                    <td className="text-right">
                      <div>1,300 <span className="admin-traffic-percentage">(16.0%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇬🇧</span>
                      United Kingdom
                    </td>
                    <td className="text-right">
                      <div>1,100 <span className="admin-traffic-percentage">(13.6%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇨🇦</span>
                      Canada
                    </td>
                    <td className="text-right">
                      <div>108 <span className="admin-traffic-percentage">(1.33%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇨🇳</span>
                      China
                    </td>
                    <td className="text-right">
                      <div>77 <span className="admin-traffic-percentage">(0.95%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇯🇵</span>
                      Japan
                    </td>
                    <td className="text-right">
                      <div>75 <span className="admin-traffic-percentage">(0.93%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇳🇱</span>
                      Netherlands
                    </td>
                    <td className="text-right">
                      <div>62 <span className="admin-traffic-percentage">(0.76%)</span></div>
                    </td>
                  </tr>
                  <tr>
                    <td className="admin-geography-country">
                      <button className="admin-geography-expand">▶</button>
                      <span className="admin-geography-flag">🇮🇪</span>
                      Ireland
                    </td>
                    <td className="text-right">
                      <div>52 <span className="admin-traffic-percentage">(0.64%)</span></div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
