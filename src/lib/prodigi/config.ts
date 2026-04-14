import type { ProdigiEnvironment } from './types'

export function getProdigiApiKey(): string | null {
  const key = process.env.PRODIGI_API_KEY
  return key && key.trim() ? key.trim() : null
}

export function getProdigiEnvironment(): ProdigiEnvironment {
  const raw = (process.env.PRODIGI_ENVIRONMENT || process.env.NODE_ENV || '').toLowerCase()
  if (raw === 'live' || raw === 'production') return 'live'
  return 'sandbox'
}

export function getProdigiBaseUrl(): string {
  return getProdigiEnvironment() === 'live'
    ? 'https://api.prodigi.com'
    : 'https://api.sandbox.prodigi.com'
}
