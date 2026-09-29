import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { safeAdminPath } from '@/lib/auth/safe-next'
import {
  adminRequestOrigin,
  authFailureCode,
  isEmailOtpType,
  redirectToAdmin,
  redirectToLogin,
  syncSignedInAdmin,
} from '@/lib/auth/finish-admin-sign-in'

/**
 * PKCE callback for magic links requested in this same browser.
 * Links opened in another browser (common on phones) have no code verifier
 * here; those use /auth/confirm with token_hash, which does not depend on it.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const next = safeAdminPath(searchParams.get('next'))

  // Never consume a token_hash on GET — mail apps prefetch links. Send the
  // person to the confirm page, which verifies only after they tap.
  if (tokenHash && type && isEmailOtpType(type)) {
    const url = new URL('/auth/confirm', adminRequestOrigin(request))
    url.searchParams.set('token_hash', tokenHash)
    url.searchParams.set('type', type)
    url.searchParams.set('next', next)
    return NextResponse.redirect(url)
  }

  if (!code) {
    return redirectToLogin(request, 'auth_failed')
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('Magic link code exchange failed:', error.message)
    return redirectToLogin(request, authFailureCode(error.message))
  }

  try {
    await syncSignedInAdmin()
  } catch (syncError) {
    console.error('Admin auth sync failed:', syncError)
  }

  return redirectToAdmin(request, next)
}
