import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { fetchSquareCatalogItemRowsFromEnv } from '@/lib/square/catalog'

/**
 * Read-only Square Item Library (Catalog ITEM + variations) for admin diagnostics.
 * Requires SQUARE_ACCESS_TOKEN and uses the same environment as checkout.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()

    const cursor = request.nextUrl.searchParams.get('cursor') || undefined
    const limitRaw = request.nextUrl.searchParams.get('limit')
    const limit = limitRaw ? parseInt(limitRaw, 10) : undefined

    const { rows, cursor: nextCursor } = await fetchSquareCatalogItemRowsFromEnv({
      cursor: cursor || null,
      limit: Number.isFinite(limit) ? limit : undefined,
    })

    return NextResponse.json({
      items: rows,
      next_cursor: nextCursor,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const message = error instanceof Error ? error.message : 'Catalog fetch failed'
    const isConfig = message.includes('SQUARE_ACCESS_TOKEN')
    return NextResponse.json(
      { error: message },
      { status: isConfig ? 503 : 502 }
    )
  }
}
