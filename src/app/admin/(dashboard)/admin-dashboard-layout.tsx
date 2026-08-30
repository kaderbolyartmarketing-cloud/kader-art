'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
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
  Search,
  Bell,
  Mail,
  ChevronDown,
  ChevronRight,
  BarChart2,
  TrendingUp,
  Users,
  DollarSign,
  ShoppingBag,
} from 'lucide-react'
import {
  hasAdminPageAccess,
  pathToAdminPageKey,
  type AdminPageKey,
} from '@/lib/auth/admin-pages'
import type { AdminSession } from '@/lib/auth/admin-session'

interface SubNavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavItem {
  name: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  pageKey: AdminPageKey
  subItems?: SubNavItem[]
}

type AdminProfile = {
  displayName: string
  email: string
  initials: string
}

function initialsFromName(name: string): string {
  const cleaned = name.trim()
  if (!cleaned) return 'AU'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
}

const navigationItems: NavItem[] = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, pageKey: 'dashboard' },
  { name: 'Products', href: '/admin/products', icon: Package, badge: '12+', pageKey: 'products' },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingBag, pageKey: 'orders' },
  { name: 'Import', href: '/admin/import', icon: Upload, pageKey: 'import' },
  { name: 'Content', href: '/admin/content', icon: Edit3, pageKey: 'content' },
  { name: 'Categories', href: '/admin/categories', icon: Tag, pageKey: 'categories' },
  { name: 'Email Marketing', href: '/admin/email-marketing', icon: Mail, pageKey: 'email' },
  {
    name: 'Analytics',
    icon: BarChart2,
    pageKey: 'analytics',
    subItems: [
      { name: 'Traffic', href: '/admin/analytics/traffic', icon: TrendingUp },
      { name: 'Engagement', href: '/admin/analytics/engagement', icon: Users },
      { name: 'Sales', href: '/admin/analytics/sales', icon: DollarSign },
    ],
  },
]

const generalItems: { name: string; href: string; icon: React.ComponentType<{ className?: string }>; pageKey: AdminPageKey }[] = [
  { name: 'Settings', href: '/admin/settings', icon: Settings, pageKey: 'settings' },
  { name: 'Help', href: '/admin/help', icon: HelpCircle, pageKey: 'help' },
]

const searchItems: { name: string; href: string; pageKey: AdminPageKey; keywords: string[] }[] = [
  { name: 'Dashboard', href: '/admin', pageKey: 'dashboard', keywords: ['overview', 'home'] },
  { name: 'Products', href: '/admin/products', pageKey: 'products', keywords: ['artworks', 'inventory'] },
  { name: 'Orders', href: '/admin/orders', pageKey: 'orders', keywords: ['fulfillment', 'shipping', 'paid', 'customers'] },
  { name: 'Import', href: '/admin/import', pageKey: 'import', keywords: ['csv', 'upload'] },
  { name: 'Content', href: '/admin/content', pageKey: 'content', keywords: ['copy', 'pages', 'seo'] },
  { name: 'Categories', href: '/admin/categories', pageKey: 'categories', keywords: ['taxonomy', 'collections'] },
  { name: 'Email Marketing', href: '/admin/email-marketing', pageKey: 'email', keywords: ['mailchimp', 'contacts'] },
  { name: 'Traffic Analytics', href: '/admin/analytics/traffic', pageKey: 'analytics', keywords: ['sessions', 'sources'] },
  { name: 'Engagement Analytics', href: '/admin/analytics/engagement', pageKey: 'analytics', keywords: ['events'] },
  { name: 'Sales Analytics', href: '/admin/analytics/sales', pageKey: 'analytics', keywords: ['revenue', 'funnel', 'abandoned'] },
  { name: 'Settings', href: '/admin/settings', pageKey: 'settings', keywords: ['tracking', 'admins'] },
  { name: 'Help Center', href: '/admin/help', pageKey: 'help', keywords: ['docs', 'guide'] },
]

export default function AdminDashboardLayout({
  children,
  session,
}: {
  children: React.ReactNode
  session: AdminSession | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const pageKeys = session?.pageKeys ?? []
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(pathname.startsWith('/admin/analytics'))
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const canAccess = (pageKey: AdminPageKey) =>
    session ? hasAdminPageAccess(pageKeys, pageKey) : false

  const visibleNavItems = useMemo(
    () => navigationItems.filter((item) => canAccess(item.pageKey)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageKeys, session]
  )

  const visibleGeneralItems = useMemo(
    () => generalItems.filter((item) => canAccess(item.pageKey)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageKeys, session]
  )

  const adminProfile = useMemo<AdminProfile>(() => {
    const email = session?.user.email || 'admin@kaderbolyart.com'
    const displayName = session?.user.display_name || email.split('@')[0] || 'Admin User'
    return {
      displayName,
      email,
      initials: initialsFromName(displayName),
    }
  }, [session])

  const filteredSearchItems = useMemo(() => {
    const allowed = searchItems.filter((item) => canAccess(item.pageKey))
    const q = searchQuery.trim().toLowerCase()
    if (!q) return allowed.slice(0, 8)
    return allowed
      .filter((item) => [item.name, ...item.keywords].join(' ').toLowerCase().includes(q))
      .slice(0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, pageKeys, session])

  useEffect(() => {
    setSearchOpen(false)
    setProfileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!session) return
    const pageKey = pathToAdminPageKey(pathname)
    if (pageKey && !hasAdminPageAccess(pageKeys, pageKey)) {
      router.replace('/admin')
    }
  }, [pathname, pageKeys, router, session])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const openSearch = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f'
      if (openSearch) {
        event.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setProfileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const goToSearchResult = (href: string) => {
    router.push(href)
    setSearchQuery('')
    setSearchOpen(false)
  }

  return (
    <div className="admin-layout">
      {sidebarOpen && (
        <div className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <div className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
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

        <nav className="admin-sidebar-nav">
          <div className="admin-nav-section">
            <p className="admin-nav-section-label">Workspace</p>
            {visibleNavItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              const hasSubItems = item.subItems && item.subItems.length > 0
              const isAnalyticsPage = pathname.startsWith('/admin/analytics')

              if (hasSubItems) {
                return (
                  <div key={item.name}>
                    <button
                      className={`admin-nav-item ${isAnalyticsPage ? 'admin-nav-item-active' : ''}`}
                      onClick={() => setAnalyticsOpen(!analyticsOpen)}
                    >
                      <div className="admin-nav-icon">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="admin-nav-text">{item.name}</span>
                      <ChevronRight
                        className={`admin-nav-chevron ${analyticsOpen ? 'admin-nav-chevron-open' : ''}`}
                      />
                    </button>
                    {analyticsOpen && item.subItems && (
                      <div className="admin-submenu">
                        {item.subItems.map((subItem) => {
                          const SubIcon = subItem.icon
                          const isSubActive = pathname === subItem.href

                          return (
                            <Link
                              key={subItem.name}
                              href={subItem.href}
                              className={`admin-submenu-item ${isSubActive ? 'admin-submenu-item-active' : ''}`}
                              onClick={() => setSidebarOpen(false)}
                            >
                              <div className="admin-nav-icon">
                                <SubIcon className="w-4 h-4" />
                              </div>
                              <span className="admin-nav-text">{subItem.name}</span>
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              }

              return (
                <Link
                  key={item.name}
                  href={item.href || '#'}
                  className={`admin-nav-item ${isActive ? 'admin-nav-item-active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <div className="admin-nav-icon">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="admin-nav-text">{item.name}</span>
                  {item.badge && <span className="admin-nav-badge">{item.badge}</span>}
                </Link>
              )
            })}
          </div>

          <div className="admin-nav-section">
            <p className="admin-nav-section-label">General</p>
            {visibleGeneralItems.map((item) => {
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

        <div className="admin-sidebar-footer">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="admin-logout-button">
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </form>
        </div>
      </div>

      <div className="admin-main-content">
        <header className="admin-top-bar">
          <div className="admin-top-bar-left">
            <button
              onClick={() => setSidebarOpen(true)}
              className="admin-mobile-menu-button"
              type="button"
              aria-label="Open navigation menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          <div className="admin-top-bar-center">
            <div
              className={`admin-search-container${searchOpen ? ' is-open' : ''}`}
              ref={searchRef}
            >
              <Search className="admin-search-icon" aria-hidden />
              <input
                type="search"
                placeholder="Search artworks, orders, customers…"
                className="admin-search-input"
                ref={searchInputRef}
                value={searchQuery}
                aria-label="Search admin pages"
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredSearchItems[0]) {
                    goToSearchResult(filteredSearchItems[0].href)
                  }
                }}
              />
              <button
                className="admin-search-shortcut"
                type="button"
                aria-label="Focus search"
                onClick={() => {
                  searchInputRef.current?.focus()
                  setSearchOpen(true)
                }}
              >
                ⌘F
              </button>
              {searchOpen && (
                <div className="admin-search-dropdown" id="admin-search-results">
                  {filteredSearchItems.length > 0 ? (
                    filteredSearchItems.map((item) => (
                      <button
                        key={item.href}
                        type="button"
                        className="admin-search-result"
                        onClick={() => goToSearchResult(item.href)}
                      >
                        <span className="admin-search-result-title">{item.name}</span>
                        <span className="admin-search-result-path">{item.href}</span>
                      </button>
                    ))
                  ) : (
                    <div className="admin-search-empty">No matches found.</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="admin-top-bar-right">
            {canAccess('email') && (
              <button
                className="admin-notification-button"
                type="button"
                onClick={() => router.push('/admin/email-marketing')}
                title="Email marketing"
              >
                <Mail className="w-5 h-5" />
              </button>
            )}
            {canAccess('analytics') && (
              <button
                className="admin-notification-button"
                type="button"
                onClick={() => router.push('/admin/analytics/sales')}
                title="Sales analytics"
              >
                <Bell className="w-5 h-5" />
              </button>
            )}
            <div className="admin-user-profile-wrap" ref={profileRef}>
              <button
                className="admin-user-profile"
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
              >
                <div className="admin-user-avatar">
                  <div className="admin-user-avatar-placeholder">{adminProfile.initials}</div>
                </div>
                <div className="admin-user-info">
                  <div className="admin-user-name">{adminProfile.displayName}</div>
                  <div className="admin-user-email">{adminProfile.email}</div>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
              {profileOpen && (
                <div className="admin-user-menu">
                  {canAccess('settings') && (
                    <Link href="/admin/settings" className="admin-user-menu-item">
                      Settings
                    </Link>
                  )}
                  {canAccess('help') && (
                    <Link href="/admin/help" className="admin-user-menu-item">
                      Help Center
                    </Link>
                  )}
                  <form action="/api/auth/logout" method="post">
                    <button type="submit" className="admin-user-menu-item admin-user-menu-logout">
                      Logout
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-page-content">{children}</main>
      </div>
    </div>
  )
}
