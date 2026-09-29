'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '../../../lib/supabase/client'
import { safeAdminPath } from '@/lib/auth/safe-next'
import './login.css'

function loginErrorMessage(code: string | null): string | null {
  if (!code) return null
  switch (code) {
    case 'not_admin':
      return 'You are not authorized to access the admin area. Please contact an administrator.'
    case 'config':
      return 'Server configuration error: Missing Supabase environment variables. Please contact the administrator.'
    case 'link_expired':
      return 'This login link has expired or was already used. Request a new one, or enter the code from the email.'
    case 'auth_failed':
      return "We couldn't sign you in from that link. Request a new one, or enter the code from the email."
    default:
      return code.length <= 180 && !/[<>]/.test(code) ? code : 'Something went wrong signing you in. Request a new link.'
  }
}

function AdminLoginForm() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const redirectTo = safeAdminPath(searchParams.get('redirectTo'))

  useEffect(() => {
    const errorParam = searchParams.get('error')
    const messageParam = searchParams.get('message')
    const mapped = loginErrorMessage(errorParam)
    if (mapped) {
      setError(mapped)
      if (errorParam === 'link_expired' || errorParam === 'auth_failed') setShowCode(true)
    } else if (messageParam && messageParam.length <= 180 && !/[<>]/.test(messageParam)) {
      setNotice(messageParam)
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setMessage('')

    const supabase = createClient()

    try {
      const checkRes = await fetch('/api/auth/check-admin-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const checkData = await checkRes.json().catch(() => ({}))

      if (!checkRes.ok || !checkData.allowed) {
        setError(
          typeof checkData.error === 'string'
            ? checkData.error
            : 'This email is not authorized for admin access.'
        )
        setIsLoading(false)
        return
      }

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        },
      })

      if (error) {
        setError(error.message)
      } else {
        setMessage('Check your email for a login link and a 6-digit code.')
        setShowCode(true)
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background Pattern */}
      <div className="login-background-pattern">
        <div className="login-orb-1"></div>
        <div className="login-orb-2"></div>
        <div className="login-orb-3"></div>
      </div>
      
      {/* Phone-like Container */}
      <div className="login-container">
        {/* Status Bar */}
        <div className="login-status-bar">
          <span className="login-status-time">9:41</span>
          <div className="login-status-icons">
            <div className="login-status-icon"></div>
            <div className="login-status-icon"></div>
            <div className="login-status-battery"></div>
          </div>
        </div>

        {/* Header Section */}
        <div className="login-header">
          {/* Icon */}
          <div className="login-icon-container">
            <div className="login-icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            {/* Decorative dots */}
            <div className="login-dot-1"></div>
            <div className="login-dot-2"></div>
          </div>
          
          <h1 className="login-title">
            Welcome to Kader Boly Art
          </h1>
          <p className="login-subtitle">
            Secure admin access
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-form-group">
            <label htmlFor="email" className="login-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="login-input"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="login-button"
          >
            {isLoading ? 'Sending Magic Link...' : 'Send Magic Link'}
          </button>
        </form>

        {/* Messages */}
        {message && (
          <div className="login-message success" role="status">
            <div>{message}</div>
          </div>
        )}

        {showCode && (
          <form method="POST" action="/api/auth/confirm" className="login-form login-code-form">
            <input type="hidden" name="email" value={email.trim()} />
            <input type="hidden" name="next" value={redirectTo} />
            <div className="login-form-group">
              <label htmlFor="login-code" className="login-label">
                Email code
              </label>
              <input
                id="login-code"
                name="token"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
                required
                className="login-input"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
            <button type="submit" className="login-button">
              Sign in with code
            </button>
          </form>
        )}

        {!showCode && (
          <p className="login-alt">
            <button type="button" className="login-text-button" onClick={() => setShowCode(true)}>
              I have a code
            </button>
          </p>
        )}

        {notice && (
          <div className="login-message notice" role="status">
            <div>{notice}</div>
          </div>
        )}

        {error && (
          <div className="login-message error" role="alert">
            <div>{error}</div>
          </div>
        )}

        {/* Footer */}
        <div className="login-footer">
          <p>
            Need help? Contact{' '}
            <a href="mailto:support@kaderbolyart.com">
              support
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={
      <div className="login-page">
        <div className="login-container">
          <div className="login-header">
            <h1 className="login-title">Loading...</h1>
          </div>
        </div>
      </div>
    }>
      <AdminLoginForm />
    </Suspense>
  )
}
