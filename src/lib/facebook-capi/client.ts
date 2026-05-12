import crypto from 'crypto'

const FACEBOOK_GRAPH_VERSION = 'v21.0'

export interface FacebookCapiConfig {
  pixelId: string
  accessToken: string
  testEventCode?: string
}

export interface FacebookCapiEventPayload {
  eventName: string
  eventId: string
  eventSourceUrl?: string
  actionSource?:
    | 'website'
    | 'email'
    | 'app'
    | 'phone_call'
    | 'chat'
    | 'physical_store'
    | 'system_generated'
    | 'business_messaging'
    | 'other'
  eventTime?: number
  customData?: Record<string, unknown>
  userData?: {
    email?: string | null
    phone?: string | null
    firstName?: string | null
    lastName?: string | null
    clientIpAddress?: string | null
    clientUserAgent?: string | null
    externalId?: string | null
  }
}

function normalizeForHash(value?: string | null): string | null {
  if (!value) return null
  const trimmed = value.trim().toLowerCase()
  return trimmed || null
}

function hashSha256(value?: string | null): string | null {
  const normalized = normalizeForHash(value)
  if (!normalized) return null
  return crypto.createHash('sha256').update(normalized).digest('hex')
}

function sanitizePhone(value?: string | null): string | null {
  if (!value) return null
  const digits = value.replace(/[^\d+]/g, '')
  return digits || null
}

function toFacebookUserData(payload: FacebookCapiEventPayload['userData']) {
  if (!payload) return undefined
  const userData: Record<string, unknown> = {}

  const em = hashSha256(payload.email)
  if (em) userData.em = [em]

  const ph = hashSha256(sanitizePhone(payload.phone))
  if (ph) userData.ph = [ph]

  const fn = hashSha256(payload.firstName)
  if (fn) userData.fn = [fn]

  const ln = hashSha256(payload.lastName)
  if (ln) userData.ln = [ln]

  const externalId = hashSha256(payload.externalId)
  if (externalId) userData.external_id = [externalId]

  if (payload.clientIpAddress) userData.client_ip_address = payload.clientIpAddress
  if (payload.clientUserAgent) userData.client_user_agent = payload.clientUserAgent

  return Object.keys(userData).length > 0 ? userData : undefined
}

export async function sendFacebookCapiEvent(
  config: FacebookCapiConfig,
  payload: FacebookCapiEventPayload
): Promise<{ success: boolean; error?: string }> {
  if (!config.pixelId || !config.accessToken) {
    return { success: false, error: 'facebook_capi_not_configured' }
  }

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: payload.eventName,
        event_time: payload.eventTime || Math.floor(Date.now() / 1000),
        event_id: payload.eventId,
        action_source: payload.actionSource || 'website',
        event_source_url: payload.eventSourceUrl,
        custom_data: payload.customData,
        user_data: toFacebookUserData(payload.userData),
      },
    ],
  }

  if (config.testEventCode) {
    body.test_event_code = config.testEventCode
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/${encodeURIComponent(config.pixelId)}/events?access_token=${encodeURIComponent(config.accessToken)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    )

    if (!response.ok) {
      const responseText = await response.text()
      return {
        success: false,
        error: `facebook_capi_http_${response.status}: ${responseText}`,
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'facebook_capi_unknown_error',
    }
  }
}

export function mapAnalyticsEventTypeToFacebookEventName(eventType: string): string | null {
  switch (eventType) {
    case 'pageview':
      return 'PageView'
    case 'product_view':
      return 'ViewContent'
    case 'add_to_cart':
      return 'AddToCart'
    case 'checkout':
      return 'InitiateCheckout'
    case 'purchase':
      return 'Purchase'
    default:
      return null
  }
}
