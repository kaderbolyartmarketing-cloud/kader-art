import { updateSession } from './src/lib/supabase/middleware'
import { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match admin routes and API routes only
     */
    '/admin/:path*',
    '/api/admin/:path*',
  ],
}
