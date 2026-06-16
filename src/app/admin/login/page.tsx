'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '../../../lib/supabase/client'
import './login.css'

function AdminLoginForm() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    // Check for error in URL params
    const errorParam = searchParams.get('error')
    if (errorParam === 'not_admin') {
      setError('You are not authorized to access the admin area. Please contact an administrator.')
    } else if (errorParam === 'config') {
      setError('Server configuration error: Missing Supabase environment variables. Please contact the administrator.')
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setMessage('')

    const supabase = createClient()
    const redirectTo = searchParams.get('redirectTo') || '/admin'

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
          emailRedirectTo: `${window.location.origin}/api/auth/callback?next=${redirectTo}`,
        },
      })

      if (error) {
        setError(error.message)
      } else {
        setMessage('Check your email for the login link!')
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
          <div className="login-message success">
            <div>{message}</div>
          </div>
        )}

        {error && (
          <div className="login-message error">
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
