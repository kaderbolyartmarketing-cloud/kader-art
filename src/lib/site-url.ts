/**
 * Single source of truth for the public site origin (no trailing slash).
 *
 * Set `NEXT_PUBLIC_SITE_URL` in production (e.g. https://www.kaderboly.art). The fallback is the
 * canonical production host so sitemap, robots, feeds, canonicals and redirects never point
 * somewhere stale if the variable is missing.
 */
export const DEFAULT_SITE_URL = 'https://www.kaderboly.art'

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || DEFAULT_SITE_URL).trim()
  return raw.replace(/\/+$/, '')
}

/** Absolute URL for a site-relative path (leading slash optional). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${getSiteUrl()}${path.startsWith('/') ? path : `/${path}`}`
}
