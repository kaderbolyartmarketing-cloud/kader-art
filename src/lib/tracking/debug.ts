/**
 * Bridge to the tracking debug log owned by `public/analytics.js` (window.KaderBolyDebug).
 *
 * Debug mode is switched on with `?kb_debug=1`. When it is off, or the script has not loaded,
 * these calls do nothing, so they are safe to leave in production code paths.
 */

export interface TrackingDebugEntry {
  channel: 'meta-pixel' | 'ga4' | 'datalayer' | 'first-party' | 'consent'
  name: string
  params?: unknown
  eventId?: string
  /** False when the call was skipped; `note` should say why. */
  sent?: boolean
  note?: string
}

declare global {
  interface Window {
    KaderBolyDebug?: {
      enabled: () => boolean
      enable: () => string
      disable: () => string
      log: (entry: TrackingDebugEntry) => void
      report: () => unknown
      dump: () => unknown
      clear: () => string
    }
  }
}

export function debugLog(entry: TrackingDebugEntry): void {
  if (typeof window === 'undefined') return
  try {
    window.KaderBolyDebug?.log(entry)
  } catch {
    // Debug logging must never affect tracking.
  }
}
