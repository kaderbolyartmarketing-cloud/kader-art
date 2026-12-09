import { resolveKey } from './env'

/**
 * Server-only Supabase secret key. Never import this file from client components.
 *
 * Reads `SUPABASE_SECRET_KEY` (`sb_secret_...`). `SUPABASE_SERVICE_ROLE_KEY` is a temporary
 * fallback for the legacy `service_role` key; remove it once the legacy keys are deactivated.
 */

export interface SupabaseServiceConfig {
  url: string
  secretKey: string
}

/** The secret key alone, for scripts that resolve their own project URL. */
export function getSupabaseSecretKey(): string | undefined {
  return resolveKey(
    { name: 'SUPABASE_SECRET_KEY', value: process.env.SUPABASE_SECRET_KEY },
    { name: 'SUPABASE_SERVICE_ROLE_KEY', value: process.env.SUPABASE_SERVICE_ROLE_KEY }
  )
}

export function getSupabaseServiceConfig(): SupabaseServiceConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const secretKey = getSupabaseSecretKey()

  if (!url || !secretKey) return null
  return { url, secretKey }
}

export function requireSupabaseServiceConfig(): SupabaseServiceConfig {
  const config = getSupabaseServiceConfig()
  if (!config) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY for service client.'
    )
  }
  return config
}
