import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import {
  adminRequestOrigin,
  authFailureCode,
  isEmailOtpType,
  redirectToAdmin,
  redirectToLogin,
  syncSignedInAdmin,
  type EmailOtpType,
} from '@/lib/auth/finish-admin-sign-in'

export const dynamic = 'force-dynamic'

type Credentials =
  | { kind: 'hash'; tokenHash: string; type: EmailOtpType; next: string | null }
  | { kind: 'code'; email: string; token: string; next: string | null }

/**
 * GET must not verify. Email apps prefetch URLs and would burn the one-time
 * token. Bounce to the page that asks for a tap.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const url = new URL('/auth/confirm', adminRequestOrigin(request))
  for (const key of ['token_hash', 'type', 'next'] as const) {
    const value = searchParams.get(key)
    if (value) url.searchParams.set(key, value)
  }
  return NextResponse.redirect(url)
}

export async function POST(request: NextRequest) {
  let credentials: Credentials | null = null

  try {
    const parsed = parseForm(await request.formData())
    credentials = parsed.credentials
    if (!credentials) return redirectToLogin(request, 'auth_failed')
  } catch (parseError) {
    console.error('Auth confirm could not read the form:', parseError)
    return redirectToLogin(request, 'auth_failed')
  }

  const supabase = await createClient()
  const { error } =
    credentials.kind === 'hash'
      ? await supabase.auth.verifyOtp({ type: credentials.type, token_hash: credentials.tokenHash })
      : await verifyEmailCode(supabase, credentials.email, credentials.token)

  if (error) {
    console.error('Auth confirm failed:', error.message)
    return redirectToLogin(request, authFailureCode(error.message))
  }

  try {
    await syncSignedInAdmin()
  } catch (syncError) {
    console.error('Admin auth sync failed:', syncError)
  }

  return redirectToAdmin(request, credentials.next)
}

function parseForm(form: FormData): { credentials: Credentials | null } {
  const next = String(form.get('next') || '')
  const tokenHash = String(form.get('token_hash') || '').trim()
  if (tokenHash) {
    const type = String(form.get('type') || 'email').trim()
    if (tokenHash.length > 512 || !isEmailOtpType(type)) return { credentials: null }
    return { credentials: { kind: 'hash', tokenHash, type, next } }
  }

  const email = String(form.get('email') || '').trim()
  const token = String(form.get('token') || '').trim()
  if (!email.includes('@') || email.length > 320 || !/^\d{6,10}$/.test(token)) return { credentials: null }
  return { credentials: { kind: 'code', email, token, next } }
}

/** signInWithOtp codes verify as `email` on current Supabase and `magiclink` on older projects. */
async function verifyEmailCode(
  supabase: Awaited<ReturnType<typeof createClient>>,
  email: string,
  token: string
) {
  const first = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (!first.error) return first
  const second = await supabase.auth.verifyOtp({ email, token, type: 'magiclink' })
  if (!second.error) return second
  return first
}
