/**
 * Shared Facebook event_id for Meta Pixel + Conversions API deduplication.
 * Must stay aligned with the duplicate logic in `public/analytics.js` (search: buildFacebookEventId).
 */
export function buildFacebookEventId(eventName: string, seed?: string | null): string {
  const normalizedEvent = (eventName || 'event').toLowerCase().replace(/[^a-z0-9_]/g, '_')
  const normalizedSeed = (seed || '').trim()
  if (normalizedSeed) {
    return `fb_${normalizedEvent}_${normalizedSeed}`
  }
  return `fb_${normalizedEvent}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}
