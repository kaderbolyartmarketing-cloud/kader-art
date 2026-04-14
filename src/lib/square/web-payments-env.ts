/**
 * Square Web Payments (browser) reads NEXT_PUBLIC_* IDs from the build.
 * InvalidApplicationIdError is often caused by quotes/newlines in .env or
 * using a production Application ID with the sandbox script (or the reverse).
 */

export function sanitizeSquareClientString(raw: string | undefined): string {
  if (raw == null) return ''
  let s = String(raw).trim()
  if (s.charCodeAt(0) === 0xfeff) {
    s = s.slice(1).trim()
  }
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim()
  }
  return s
}

/**
 * Returns a user-facing message if the app ID clearly conflicts with environment.
 * Returns null if we cannot detect a mismatch (caller still may get SDK errors).
 */
export function squareApplicationIdEnvHint(
  applicationId: string,
  isProduction: boolean
): string | null {
  const id = applicationId.toLowerCase()
  if (!id) return null

  if (isProduction) {
    if (id.startsWith('sandbox-')) {
      return 'NEXT_PUBLIC_SQUARE_ENVIRONMENT is production but the Application ID looks like a sandbox ID. Use a production Application ID from Square Developer Dashboard, or set NEXT_PUBLIC_SQUARE_ENVIRONMENT to sandbox.'
    }
  } else {
    if (id.startsWith('sq0idp-')) {
      return 'NEXT_PUBLIC_SQUARE_ENVIRONMENT is sandbox but the Application ID looks like a production ID (sq0idp-…). Use the Sandbox Application ID from Developer Dashboard → Applications, or switch to production mode with a production app ID.'
    }
  }
  return null
}
