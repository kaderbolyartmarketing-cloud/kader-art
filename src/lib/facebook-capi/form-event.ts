import type { SupabaseClient } from '@supabase/supabase-js'
import { sendFacebookCapiEvent } from './client'
import { loadFacebookCapiConfig } from './config'
import { buildFacebookEventId } from '@/lib/tracking/facebook-event-id'
import { readMetaAttribution } from '@/lib/tracking/meta-attribution'

export type CapiFormEventName = 'Lead' | 'CompleteRegistration'

type RequestLike = {
  cookies: { get(name: string): { value: string } | undefined }
  headers: { get(name: string): string | null }
}

/**
 * The browser creates the event id (shared with `fbq(..., { eventID })`) and posts it with the
 * form. Accept it only if it has the shape `buildFacebookEventId` produces for this event;
 * otherwise fall back to a server id (the event still counts, it just won't de-duplicate).
 */
export function acceptClientEventId(eventName: CapiFormEventName, value: unknown): string {
  const prefix = buildFacebookEventId(eventName, 'x').slice(0, -1)
  if (typeof value === 'string' && value.startsWith(prefix) && /^[a-z0-9_]{1,120}$/i.test(value)) {
    return value
  }
  return buildFacebookEventId(eventName)
}

/**
 * Server-side Meta Lead / CompleteRegistration for a form the visitor just submitted.
 * Sent regardless of cookie consent (agency decision); best-effort, never throws.
 */
export async function sendCapiFormEvent(
  supabase: SupabaseClient,
  request: RequestLike,
  params: {
    eventName: CapiFormEventName
    eventId: unknown
    email: string
    firstName?: string
    lastName?: string
    /** `form_name`, matching the browser pixel's content_name. */
    contentName: string
  }
): Promise<void> {
  try {
    const config = await loadFacebookCapiConfig(supabase)
    if (!config) return

    const attribution = readMetaAttribution(request.cookies, request.headers)
    const result = await sendFacebookCapiEvent(config, {
      eventName: params.eventName,
      eventId: acceptClientEventId(params.eventName, params.eventId),
      actionSource: 'website',
      eventSourceUrl: request.headers.get('referer') || undefined,
      customData: { content_name: params.contentName },
      userData: {
        email: params.email,
        firstName: params.firstName || null,
        lastName: params.lastName || null,
        fbp: attribution?.fbp ?? null,
        fbc: attribution?.fbc ?? null,
        clientIpAddress: attribution?.ip ?? null,
        clientUserAgent: attribution?.userAgent ?? null,
      },
    })
    if (!result.success) {
      console.error(`[Facebook CAPI] ${params.eventName} failed:`, result.error)
    }
  } catch (error) {
    console.error(`[Facebook CAPI] ${params.eventName} error:`, error)
  }
}
