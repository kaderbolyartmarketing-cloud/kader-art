'use client'

/**
 * First-party conversion helpers (Supabase via public/analytics.js).
 * Do not send PII (email, message body) — use stable form_name / button_id only.
 */

export function trackFormConversion(
  formName: string,
  extra?: { page_path?: string; [key: string]: unknown }
): void {
  if (typeof window === 'undefined' || !window.KaderBolyAnalytics?.trackFormSubmit) return
  window.KaderBolyAnalytics.trackFormSubmit({
    form_name: formName,
    ...extra,
  })
}

export function trackButtonConversion(
  buttonId: string,
  extra?: { label?: string; page_path?: string }
): void {
  if (typeof window === 'undefined' || !window.KaderBolyAnalytics?.trackButtonClick) return
  window.KaderBolyAnalytics.trackButtonClick({
    button_id: buttonId,
    ...extra,
  })
}
