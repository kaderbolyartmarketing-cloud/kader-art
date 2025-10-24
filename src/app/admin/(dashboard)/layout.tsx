'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Package, 
  Upload, 
  Edit3, 
  Tag, 
  Settings, 
  HelpCircle, 
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Mail,
  ChevronDown
} from 'lucide-react'

const navigationItems = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, active: true },
  { name: 'Products', href: '/admin/products', icon: Package, badge: '12+' },
  { name: 'Import', href: '/admin/import', icon: Upload },
  { name: 'Content', href: '/admin/content', icon: Edit3 },
  { name: 'Categories', href: '/admin/categories', icon: Tag },
]

const generalItems = [
  { name: 'Settings', href: '/admin/settings', icon: Settings },
  { name: 'Help', href: '/admin/help', icon: HelpCircle },
]

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()

  return (
    <div className="admin-layout">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
        {/* Logo */}
        <div className="admin-sidebar-header">
          <div className="admin-logo">
            <div className="admin-logo-icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="admin-logo-text">Kader Boly Art</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="admin-sidebar-nav">
          <div className="admin-nav-section">
            {navigationItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`admin-nav-item ${isActive ? 'admin-nav-item-active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <div className="admin-nav-icon">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="admin-nav-text">{item.name}</span>
                  {item.badge && (
                    <span className="admin-nav-badge">{item.badge}</span>
                  )}
                </Link>
              )
            })}
          </div>

          <div className="admin-nav-section">
            {generalItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`admin-nav-item ${isActive ? 'admin-nav-item-active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <div className="admin-nav-icon">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="admin-nav-text">{item.name}</span>
                </Link>
              )
            })}
          </div>
        </nav>

        {/* Mobile App Card */}
        {/* <div className="admin-mobile-app-card">
          <div className="admin-mobile-app-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="admin-mobile-app-content">
            <h3 className="admin-mobile-app-title">Download our Mobile App</h3>
            <p className="admin-mobile-app-subtitle">Get easy in another way.</p>
          </div>
          <button className="admin-mobile-app-button">Download</button>
        </div> */}

        {/* Logout */}
        <div className="admin-sidebar-footer">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="admin-logout-button">
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </form>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main-content">
        {/* Top Bar */}
        <header className="admin-top-bar">
          <div className="admin-top-bar-left">
            <button
              onClick={() => setSidebarOpen(true)}
              className="admin-mobile-menu-button"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          <div className="admin-top-bar-center">
            <div className="admin-search-container">
              <Search className="admin-search-icon" />
              <input
                type="text"
                placeholder="Search artworks, orders, customers..."
                className="admin-search-input"
              />
              <button className="admin-search-shortcut">⌘F</button>
            </div>
          </div>

          <div className="admin-top-bar-right">
            <button className="admin-notification-button">
              <Mail className="w-5 h-5" />
            </button>
            <button className="admin-notification-button">
              <Bell className="w-5 h-5" />
            </button>
            <div className="admin-user-profile">
              <div className="admin-user-avatar">
                <div className="admin-user-avatar-placeholder">TM</div>
              </div>
              <div className="admin-user-info">
                <div className="admin-user-name">Admin User</div>
                <div className="admin-user-email">admin@kaderbolyart.com</div>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="admin-page-content">
          {children}
        </main>
      </div>
    </div>
  )
}
