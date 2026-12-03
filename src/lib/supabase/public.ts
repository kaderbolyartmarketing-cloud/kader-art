import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Cookie-less anon Supabase client for public, read-only data (sitemap, feeds, redirects).
 * Unlike `server.ts` it does not touch `cookies()`, so it is usable from route handlers and
 * metadata routes without opting the caller into per-request rendering.
 */
export function createPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY for public client.'
    )
  }

  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
