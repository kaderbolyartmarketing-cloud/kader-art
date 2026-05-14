'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '../../../lib/supabase/client'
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

interface SubNavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavItem {
  name: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  active?: boolean
  badge?: string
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
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, active: true },
  { name: 'Products', href: '/admin/products', icon: Package, badge: '12+' },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { name: 'Import', href: '/admin/import', icon: Upload },
  { name: 'Content', href: '/admin/content', icon: Edit3 },
  { name: 'Categories', href: '/admin/categories', icon: Tag },
  { name: 'Email Marketing', href: '/admin/email-marketing', icon: Mail },
  { 
    name: 'Analytics', 
    icon: BarChart2, 
    subItems: [
      { name: 'Traffic', href: '/admin/analytics/traffic', icon: TrendingUp },
      { name: 'Engagement', href: '/admin/analytics/engagement', icon: Users },
      { name: 'Sales', href: '/admin/analytics/sales', icon: DollarSign },
    ]
  },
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
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(pathname.startsWith('/admin/analytics'))
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [adminProfile, setAdminProfile] = useState<AdminProfile>({
    displayName: 'Admin User',
    email: 'admin@kaderbolyart.com',
    initials: 'AU',
  })
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const searchItems = useMemo(
    () => [
      { name: 'Dashboard', href: '/admin', keywords: ['overview', 'home'] },
      { name: 'Products', href: '/admin/products', keywords: ['artworks', 'inventory'] },
      { name: 'Orders', href: '/admin/orders', keywords: ['fulfillment', 'shipping', 'paid', 'customers'] },
      { name: 'Import', href: '/admin/import', keywords: ['csv', 'upload'] },
      { name: 'Content', href: '/admin/content', keywords: ['copy', 'pages', 'seo'] },
      { name: 'Categories', href: '/admin/categories', keywords: ['taxonomy', 'collections'] },
      { name: 'Email Marketing', href: '/admin/email-marketing', keywords: ['mailchimp', 'contacts'] },
      { name: 'Traffic Analytics', href: '/admin/analytics/traffic', keywords: ['sessions', 'sources'] },
      { name: 'Engagement Analytics', href: '/admin/analytics/engagement', keywords: ['events'] },
      { name: 'Sales Analytics', href: '/admin/analytics/sales', keywords: ['revenue', 'funnel', 'abandoned'] },
      { name: 'Settings', href: '/admin/settings', keywords: ['tracking', 'admins'] },
      { name: 'Help Center', href: '/admin/help', keywords: ['docs', 'guide'] },
    ],
    []
  )

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return searchItems.slice(0, 8)
    return searchItems
      .filter((item) => [item.name, ...item.keywords].join(' ').toLowerCase().includes(q))
      .slice(0, 8)
  }, [searchItems, searchQuery])

  useEffect(() => {
    setSearchOpen(false)
    setProfileOpen(false)
  }, [pathname])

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

  useEffect(() => {
    const supabase = createClient()
    let mounted = true

    const resolveProfile = async () => {
      const { data } = await supabase.auth.getUser()
      const user = data.user
      if (!mounted || !user) return

      const metadata = (user.user_metadata || {}) as Record<string, unknown>
      const fullName =
        (typeof metadata.full_name === 'string' && metadata.full_name) ||
        (typeof metadata.name === 'string' && metadata.name) ||
        (typeof metadata.display_name === 'string' && metadata.display_name) ||
        ''
      const email = user.email || 'admin@kaderbolyart.com'
      const displayName = fullName || email.split('@')[0] || 'Admin User'

      setAdminProfile({
        displayName,
        email,
        initials: initialsFromName(displayName),
      })
    }

    resolveProfile()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      resolveProfile()
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const goToSearchResult = (href: string) => {
    router.push(href)
    setSearchQuery('')
    setSearchOpen(false)
  }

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
            <div className="admin-search-container" ref={searchRef}>
              <Search className="admin-search-icon" />
              <input
                type="text"
                placeholder="Search artworks, orders, customers..."
                className="admin-search-input"
                ref={searchInputRef}
                value={searchQuery}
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
                onClick={() => {
                  searchInputRef.current?.focus()
                  setSearchOpen(true)
                }}
              >
                ⌘F
              </button>
              {searchOpen && (
                <div className="admin-search-dropdown">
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
            <button
              className="admin-notification-button"
              type="button"
              onClick={() => router.push('/admin/email-marketing')}
              title="Email marketing"
            >
              <Mail className="w-5 h-5" />
            </button>
            <button
              className="admin-notification-button"
              type="button"
              onClick={() => router.push('/admin/analytics/sales')}
              title="Sales analytics"
            >
              <Bell className="w-5 h-5" />
            </button>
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
                  <Link href="/admin/settings" className="admin-user-menu-item">
                    Settings
                  </Link>
                  <Link href="/admin/help" className="admin-user-menu-item">
                    Help Center
                  </Link>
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

        {/* Page Content */}
        <main className="admin-page-content">
          {children}
        </main>
      </div>
    </div>
  )
}
