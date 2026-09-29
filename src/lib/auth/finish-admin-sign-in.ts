import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { syncAdminUserOnAuth } from '@/lib/auth/sync-admin-auth'
import { safeAdminPath } from '@/lib/auth/safe-next'

export const EMAIL_OTP_TYPES = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'] as const
export type EmailOtpType = (typeof EMAIL_OTP_TYPES)[number]

export function isEmailOtpType(value: string): value is EmailOtpType {
  return (EMAIL_OTP_TYPES as readonly string[]).includes(value)
}

/** Public origin, honoring the proxy host in production. */
export function adminRequestOrigin(request: NextRequest): string {
  const { origin } = new URL(request.url)
  if (process.env.NODE_ENV === 'development') return origin
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  if (forwardedHost) return `https://${forwardedHost}`
  return origin
}

export function authFailureCode(message: string): 'link_expired' | 'auth_failed' {
  const normalized = message.toLowerCase()
  if (normalized.includes('expired') || normalized.includes('already') || normalized.includes('invalid')) {
    return 'link_expired'
  }
  return 'auth_failed'
}

/** Link the signed-in Supabase user to admin_users. Call after the session cookies are set. */
export async function syncSignedInAdmin(): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email || !user.id) return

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
}

export function redirectToAdmin(request: NextRequest, nextParam: string | null): NextResponse {
  return NextResponse.redirect(`${adminRequestOrigin(request)}${safeAdminPath(nextParam)}`)
}

export function redirectToLogin(request: NextRequest, error: string): NextResponse {
  const url = new URL('/admin/login', adminRequestOrigin(request))
  url.searchParams.set('error', error)
  return NextResponse.redirect(url)
}
