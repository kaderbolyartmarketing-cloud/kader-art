import { createClient } from '../../../../lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { syncAdminUserOnAuth } from '@/lib/auth/sync-admin-auth'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/admin'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user?.email && user.id) {
        try {
          const metadata = (user.user_metadata || {}) as Record<string, unknown>
          const displayName =
            (typeof metadata.display_name === 'string' && metadata.display_name) ||
            (typeof metadata.full_name === 'string' && metadata.full_name) ||
            (typeof metadata.name === 'string' && metadata.name) ||
            null

          await syncAdminUserOnAuth({
            authUserId: user.id,
            email: user.email,
            displayName,
          })
        } catch (syncError) {
          console.error('Admin auth sync failed:', syncError)
        }
      }

      const forwardedHost = request.headers.get('x-forwarded-host')
      const isLocalEnv = process.env.NODE_ENV === 'development'
      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`)
      } else {
        return NextResponse.redirect(`${origin}${next}`)
      }
    }
  }

  return NextResponse.redirect(`${origin}/admin/login?error=Could not authenticate user`)
}
