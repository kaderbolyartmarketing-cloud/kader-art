import { NextRequest, NextResponse } from 'next/server'
import { searchPublishedProductsByTitle } from '@/lib/storefront/search-products'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? ''
  const results = await searchPublishedProductsByTitle(q)
  return NextResponse.json({ results })
}
