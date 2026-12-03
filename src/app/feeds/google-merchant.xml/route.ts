import { NextResponse, type NextRequest } from 'next/server'
import { createPublicClient } from '@/lib/supabase/public'
import { loadFeedProducts } from '@/lib/feeds/load-feed-products'
import { buildFeedItems, renderFeedXml } from '@/lib/feeds/google-merchant'
import { getSiteUrl } from '@/lib/site-url'

/**
 * Google Merchant Center product feed.  GET /feeds/google-merchant.xml
 * Add `?format=report` for a JSON summary (item count, skipped products, thin descriptions).
 *
 * Lives outside /api because robots.txt disallows /api/ and Merchant Center fetches this URL.
 * Contains only data already public on the storefront. Cached briefly at the edge; Merchant
 * Center is configured to fetch on a schedule, so a few minutes of staleness is fine.
 */
export const dynamic = 'force-dynamic'

const CACHE_CONTROL = 'public, s-maxage=600, stale-while-revalidate=3600'

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl()

  try {
    const { products, catalog } = await loadFeedProducts(createPublicClient())
    const result = buildFeedItems(products, { siteUrl, catalog })

    if (request.nextUrl.searchParams.get('format') === 'report') {
      return NextResponse.json(
        {
          generatedAt: new Date().toISOString(),
          products: products.length,
          items: result.items.length,
          skipped: result.skipped,
          thinDescriptions: result.thinDescriptions,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const xml = renderFeedXml(result.items, {
      title: 'Kader Boly Art',
      link: siteUrl,
      description: 'Original paintings, prints and textiles by Kader Boly.',
    })

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': CACHE_CONTROL,
      },
    })
  } catch (error) {
    console.error('[merchant feed] build failed:', error)
    return NextResponse.json({ error: 'feed_unavailable' }, { status: 503 })
  }
}
