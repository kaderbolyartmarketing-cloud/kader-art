import { getProdigiApiKey, getProdigiBaseUrl } from './config'
import type {
  ProdigiCreateOrderRequest,
  ProdigiCreateOrderResponse,
  ProdigiErrorBody,
  ProdigiGetOrderResponse,
  ProdigiOrderActionsResponse,
} from './types'

export class ProdigiApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: ProdigiErrorBody
  ) {
    super(message)
    this.name = 'ProdigiApiError'
  }
}

function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

async function parseJsonSafe(text: string): Promise<unknown> {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

type ProdigiSuccessBody = { outcome: string }

async function prodigiRequest<T extends ProdigiSuccessBody>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const apiKey = getProdigiApiKey()
  if (!apiKey) {
    throw new ProdigiApiError('PRODIGI_API_KEY is not configured', 500)
  }

  const url = joinUrl(getProdigiBaseUrl(), path)
  const res = await fetch(url, {
    ...init,
    headers: {
      'X-API-Key': apiKey,
      ...(init?.body != null ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers as Record<string, string> | undefined),
    },
  })

  const text = await res.text()
  const parsed = (await parseJsonSafe(text)) as T | ProdigiErrorBody | string

  if (!res.ok) {
    const errBody = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as ProdigiErrorBody)
      : undefined
    const msg =
      errBody?.statusText ||
      (typeof parsed === 'string' ? parsed : text) ||
      `Prodigi error ${res.status}`
    throw new ProdigiApiError(msg, res.status, errBody)
  }

  const ok = parsed as T
  if (!ok || typeof ok !== 'object' || !('outcome' in ok)) {
    throw new ProdigiApiError('Unexpected Prodigi response shape', res.status)
  }

  return ok
}

/**
 * POST /v4.0/Orders — create fulfillment order.
 * @see https://www.prodigi.com/print-api/docs/reference/#introduction
 */
export async function prodigiCreateOrder(
  body: ProdigiCreateOrderRequest
): Promise<ProdigiCreateOrderResponse> {
  return prodigiRequest<ProdigiCreateOrderResponse>('/v4.0/Orders', {
    method: 'POST',
    body: JSON.stringify({
      merchantReference: body.merchantReference,
      shippingMethod: body.shippingMethod,
      idempotencyKey: body.idempotencyKey,
      recipient: body.recipient,
      items: body.items,
      metadata: body.metadata,
    }),
  })
}

/**
 * GET /v4.0/Orders/{prodigiOrderId}
 */
export async function prodigiGetOrderById(
  prodigiOrderId: string
): Promise<ProdigiGetOrderResponse> {
  const id = encodeURIComponent(prodigiOrderId.trim())
  return prodigiRequest<ProdigiGetOrderResponse>(`/v4.0/Orders/${id}`, { method: 'GET' })
}

/**
 * GET /v4.0/Orders/{prodigiOrderId}/actions — which updates are still allowed.
 */
export async function prodigiGetOrderActions(
  prodigiOrderId: string
): Promise<ProdigiOrderActionsResponse> {
  const id = encodeURIComponent(prodigiOrderId.trim())
  return prodigiRequest<ProdigiOrderActionsResponse>(`/v4.0/Orders/${id}/actions`, {
    method: 'GET',
  })
}
