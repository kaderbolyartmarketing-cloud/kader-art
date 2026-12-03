import { NextResponse, type NextRequest } from 'next/server'
import { createPublicClient } from '@/lib/supabase/public'
import { resolvePublishedProductPath } from '@/lib/storefront/load-published-product-paths'
import { getSiteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

/**
 * Legacy Squarespace product URLs: /shop/p/{slug}  ->  /artwork/.../{slug}
 *
 * Slugs were preserved during migration, so the slug alone identifies the product. A permanent
 * (301) redirect transfers search equity and keeps Merchant Center / social links alive.
 * Unknown slugs fall back to the catalog with a temporary redirect so a typo or a transient
 * lookup failure is never cached as permanent.
 */
export async function GET(_request: NextRequest, { params }: Props) {
  const { slug: rawSlug } = await params
  const slug = decodeURIComponent(rawSlug).trim()
  const origin = getSiteUrl()

  if (slug) {
    try {
      const path = await resolvePublishedProductPath(createPublicClient(), slug)
      if (path) {
        return NextResponse.redirect(`${origin}${path}`, 301)
      }
    } catch (error) {
      console.error('[legacy redirect] lookup failed:', error)
    }
  }

  return NextResponse.redirect(`${origin}/artwork`, 302)
}
