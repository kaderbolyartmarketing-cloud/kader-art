/**
 * Meta match signals captured at checkout so the server-side Purchase (sent later from the Square
 * webhook, where there is no browser) can still carry `fbp`, `fbc`, IP and user agent.
 */

export type MetaAttribution = {
  fbp?: string
  fbc?: string
  ip?: string
  userAgent?: string
}

type CookieReader = { get(name: string): { value: string } | undefined }
type HeaderReader = { get(name: string): string | null }

export function readMetaAttribution(
  cookies: CookieReader,
  headers: HeaderReader
): MetaAttribution | null {
  const out: MetaAttribution = {}

  const fbp = cookies.get('_fbp')?.value?.trim()
  if (fbp) out.fbp = fbp
  const fbc = cookies.get('_fbc')?.value?.trim()
  if (fbc) out.fbc = fbc

  const forwarded = headers.get('x-forwarded-for') || headers.get('x-real-ip') || ''
  const ip = forwarded.split(',')[0].trim()
  if (ip) out.ip = ip
  const userAgent = headers.get('user-agent')?.trim()
  if (userAgent) out.userAgent = userAgent

  return Object.keys(out).length > 0 ? out : null
}

/** Defensive read of the attribution blob persisted under `orders.delivery_details.attribution`. */
export function parseMetaAttribution(deliveryDetails: unknown): MetaAttribution | null {
  if (!deliveryDetails || typeof deliveryDetails !== 'object') return null
  const raw = (deliveryDetails as { attribution?: unknown }).attribution
  if (!raw || typeof raw !== 'object') return null
  const a = raw as Record<string, unknown>
  const out: MetaAttribution = {}
  for (const key of ['fbp', 'fbc', 'ip', 'userAgent'] as const) {
    const v = a[key]
    if (typeof v === 'string' && v.trim()) out[key] = v.trim()
  }
  return Object.keys(out).length > 0 ? out : null
}
