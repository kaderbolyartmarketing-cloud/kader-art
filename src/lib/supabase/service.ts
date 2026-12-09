import { createClient } from '@supabase/supabase-js'
import { requireSupabaseServiceConfig } from './service-env'

/**
 * Server-only Supabase client using the secret key.
 * Bypasses RLS — use only in trusted API routes / webhooks for fulfillment and automation.
 */
export function createServiceClient() {
  const { url, secretKey } = requireSupabaseServiceConfig()

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
