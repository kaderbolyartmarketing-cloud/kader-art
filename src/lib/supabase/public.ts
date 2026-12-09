import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { requireSupabasePublicConfig } from './env'

/**
 * Cookie-less publishable-key Supabase client for public, read-only data (sitemap, feeds,
 * redirects). Unlike `server.ts` it does not touch `cookies()`, so it is usable from route
 * handlers and metadata routes without opting the caller into per-request rendering.
 */
export function createPublicClient() {
  const { url, publishableKey } = requireSupabasePublicConfig()

  return createSupabaseClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
