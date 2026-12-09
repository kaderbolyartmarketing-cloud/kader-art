import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getSupabasePublicConfig, requireSupabasePublicConfig, resetLegacyWarnings } from './env'
import { getSupabaseServiceConfig, requireSupabaseServiceConfig } from './service-env'

const VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
] as const

describe('supabase env', () => {
  const saved: Record<string, string | undefined> = {}
  let warn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    for (const name of VARS) {
      saved[name] = process.env[name]
      delete process.env[name]
    }
    resetLegacyWarnings()
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    for (const name of VARS) {
      if (saved[name] === undefined) delete process.env[name]
      else process.env[name] = saved[name]
    }
    warn.mockRestore()
  })

  describe('public config', () => {
    it('uses the publishable key', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_new'

      expect(getSupabasePublicConfig()).toEqual({
        url: 'https://x.supabase.co',
        publishableKey: 'sb_publishable_new',
      })
      expect(warn).not.toHaveBeenCalled()
    })

    it('prefers the publishable key over the legacy anon key', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_new'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'legacy-anon'

      expect(getSupabasePublicConfig()?.publishableKey).toBe('sb_publishable_new')
      expect(warn).not.toHaveBeenCalled()
    })

    it('falls back to the legacy anon key and warns once', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'legacy-anon'

      expect(getSupabasePublicConfig()?.publishableKey).toBe('legacy-anon')
      getSupabasePublicConfig()
      expect(warn).toHaveBeenCalledTimes(1)
      expect(String(warn.mock.calls[0][0])).toContain('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
    })

    it('trims whitespace and ignores a blank new key', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = ' https://x.supabase.co \n'
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = '   '
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ' legacy-anon\n'

      expect(getSupabasePublicConfig()).toEqual({
        url: 'https://x.supabase.co',
        publishableKey: 'legacy-anon',
      })
    })

    it('returns null when anything is missing, and require names the new variables', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'

      expect(getSupabasePublicConfig()).toBeNull()
      expect(() => requireSupabasePublicConfig()).toThrow('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
    })
  })

  describe('service config', () => {
    it('uses the secret key', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.SUPABASE_SECRET_KEY = 'sb_secret_new'

      expect(getSupabaseServiceConfig()).toEqual({
        url: 'https://x.supabase.co',
        secretKey: 'sb_secret_new',
      })
      expect(warn).not.toHaveBeenCalled()
    })

    it('prefers the secret key over the legacy service role key', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.SUPABASE_SECRET_KEY = 'sb_secret_new'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'legacy-service'

      expect(getSupabaseServiceConfig()?.secretKey).toBe('sb_secret_new')
    })

    it('falls back to the legacy service role key and warns once', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'legacy-service'

      expect(getSupabaseServiceConfig()?.secretKey).toBe('legacy-service')
      getSupabaseServiceConfig()
      expect(warn).toHaveBeenCalledTimes(1)
      expect(String(warn.mock.calls[0][0])).toContain('SUPABASE_SECRET_KEY')
    })

    it('never logs key values', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'super-secret-value'

      getSupabaseServiceConfig()
      expect(JSON.stringify(warn.mock.calls)).not.toContain('super-secret-value')
    })

    it('returns null when missing, and require names the new variable', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'

      expect(getSupabaseServiceConfig()).toBeNull()
      expect(() => requireSupabaseServiceConfig()).toThrow('SUPABASE_SECRET_KEY')
    })
  })
})
