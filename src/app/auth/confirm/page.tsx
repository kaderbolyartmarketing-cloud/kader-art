import type { Metadata } from 'next'
import Link from 'next/link'
import { safeAdminPath } from '@/lib/auth/safe-next'
import { isEmailOtpType } from '@/lib/auth/finish-admin-sign-in'
import '../../admin/login/login.css'

export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) || ''
}

export default async function AuthConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const tokenHash = first(params.token_hash).trim()
  const type = first(params.type).trim() || 'email'
  const next = safeAdminPath(first(params.next))
  const ready = Boolean(tokenHash) && tokenHash.length <= 512 && isEmailOtpType(type)

  return (
    <div className="login-page">
      <div className="login-background-pattern" aria-hidden>
        <div className="login-orb-1"></div>
        <div className="login-orb-2"></div>
        <div className="login-orb-3"></div>
      </div>

      <div className="login-container">
        <div className="login-header">
          <div className="login-icon-container">
            <div className="login-icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>
          <h1 className="login-title">Sign in to admin</h1>
          <p className="login-subtitle">
            {ready
              ? 'Tap continue to finish signing in. This extra step keeps mail apps from using the link before you do.'
              : 'This sign-in link is incomplete or was already used.'}
          </p>
        </div>

        {ready ? (
          <form method="POST" action="/api/auth/confirm" className="login-form">
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="next" value={next} />
            <button type="submit" className="login-button">
              Continue
            </button>
          </form>
        ) : (
          <div className="login-message error">
            <div>Request a new magic link from the login page.</div>
          </div>
        )}

        <div className="login-footer">
          <p>
            <Link href="/admin/login">Back to login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
