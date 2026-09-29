const DEFAULT_PATH = '/admin'

/**
 * Only allow a same-site admin path. Rejects absolute URLs, protocol-relative
 * URLs, and anything outside /admin so the post-login redirect can't be used
 * as an open redirect.
 */
export function safeAdminPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_PATH

  let value = next.trim()
  if (!value) return DEFAULT_PATH

  if (value.includes('://') || value.startsWith('//')) {
    try {
      const url = new URL(value)
      value = `${url.pathname}${url.search}`
    } catch {
      return DEFAULT_PATH
    }
  }

  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return DEFAULT_PATH
  if (value !== '/admin' && !value.startsWith('/admin/')) return DEFAULT_PATH
  if (value === '/admin/login' || value.startsWith('/admin/login?') || value.startsWith('/admin/login/')) {
    return DEFAULT_PATH
  }

  return value
}
