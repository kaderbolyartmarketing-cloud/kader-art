/**
 * Supabase credentials that are safe to use in browser code.
 *
 * Supabase is retiring the legacy JWT-based `anon` and `service_role` keys in favour of
 * publishable (`sb_publishable_...`) and secret (`sb_secret_...`) keys. The new variables win.
 * The legacy variable stays as a temporary fallback so a deploy that only has old keys keeps
 * working. After the legacy keys are deactivated, delete every `legacy` argument below.
 *
 * `NEXT_PUBLIC_*` variables must be written out literally (`process.env.NEXT_PUBLIC_X`).
 * Next.js inlines them at build time and cannot look them up by a dynamic name in the browser.
 *
 * The server-only secret key lives in `service-env.ts` so browser bundles never import it.
 */

export interface SupabasePublicConfig {
  url: string
  publishableKey: string
}

export interface EnvVar {
  name: string
  value: string | undefined
}

const warnedLegacy = new Set<string>()

/** Prefer the new variable, then the legacy one. Warns once per process on the server. */
export function resolveKey(next: EnvVar, legacy: EnvVar): string | undefined {
  const preferred = next.value?.trim()
  if (preferred) return preferred

  const fallback = legacy.value?.trim()
  if (!fallback) return undefined

  if (typeof window === 'undefined' && !warnedLegacy.has(legacy.name)) {
    warnedLegacy.add(legacy.name)
    console.warn(`[supabase] ${legacy.name} is deprecated. Set ${next.name} to a new API key.`)
  }
  return fallback
}

/** @internal Test helper: forget which legacy warnings were already logged. */
export function resetLegacyWarnings(): void {
  warnedLegacy.clear()
}

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const publishableKey = resolveKey(
    { name: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', value: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    { name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }
  )

  if (!url || !publishableKey) return null
  return { url, publishableKey }
}

export function requireSupabasePublicConfig(): SupabasePublicConfig {
  const config = getSupabasePublicConfig()
  if (!config) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Set both in your environment variables.'
    )
  }
  return config
}
