/** Admin dashboard pages that can be granted per role. */

export const ADMIN_PAGE_DEFINITIONS = [
  { key: 'dashboard', label: 'Dashboard', href: '/admin', pathPrefix: '/admin' },
  { key: 'products', label: 'Products', href: '/admin/products', pathPrefix: '/admin/products' },
  { key: 'orders', label: 'Orders', href: '/admin/orders', pathPrefix: '/admin/orders' },
  { key: 'import', label: 'Import', href: '/admin/import', pathPrefix: '/admin/import' },
  { key: 'content', label: 'Content', href: '/admin/content', pathPrefix: '/admin/content' },
  { key: 'categories', label: 'Categories', href: '/admin/categories', pathPrefix: '/admin/categories' },
  { key: 'email', label: 'Email Marketing', href: '/admin/email-marketing', pathPrefix: '/admin/email-marketing' },
  { key: 'analytics', label: 'Analytics', href: '/admin/analytics', pathPrefix: '/admin/analytics' },
  { key: 'settings', label: 'Settings', href: '/admin/settings', pathPrefix: '/admin/settings' },
  { key: 'help', label: 'Help', href: '/admin/help', pathPrefix: '/admin/help' },
] as const

export type AdminPageKey = (typeof ADMIN_PAGE_DEFINITIONS)[number]['key']

export const ALL_ADMIN_PAGE_KEYS: AdminPageKey[] = ADMIN_PAGE_DEFINITIONS.map((p) => p.key)

export function pathToAdminPageKey(pathname: string): AdminPageKey | null {
  const path = pathname.split('?')[0].replace(/\/$/, '') || '/admin'
  if (path === '/admin') return 'dashboard'

  const sorted = [...ADMIN_PAGE_DEFINITIONS].sort(
    (a, b) => b.pathPrefix.length - a.pathPrefix.length
  )
  for (const page of sorted) {
    if (page.key === 'dashboard') continue
    if (path === page.pathPrefix || path.startsWith(`${page.pathPrefix}/`)) {
      return page.key
    }
  }
  return null
}

export function adminPageKeyLabel(key: AdminPageKey): string {
  return ADMIN_PAGE_DEFINITIONS.find((p) => p.key === key)?.label ?? key
}

export function normalizePageKeys(keys: string[] | null | undefined): AdminPageKey[] {
  if (!keys?.length) return []
  if (keys.includes('*')) return [...ALL_ADMIN_PAGE_KEYS]
  const allowed = new Set(ALL_ADMIN_PAGE_KEYS)
  return keys.filter((k): k is AdminPageKey => allowed.has(k as AdminPageKey))
}

export function hasAdminPageAccess(pageKeys: string[], pageKey: AdminPageKey): boolean {
  if (pageKeys.includes('*')) return true
  return pageKeys.includes(pageKey)
}
