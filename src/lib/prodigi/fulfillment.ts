import { createServiceClient } from '../supabase/service'
import { prodigiCreateOrder, ProdigiApiError } from './client'
import { getProdigiApiKey } from './config'
import {
  buildProdigiCreateOrderRequest,
  type DeliverySnapshot,
  type OrderCartItemSnapshot,
  type VariantFulfillmentMappingRow,
} from './mapper'

const IDEMPOTENCY_PREFIX = 'kader-square-'
const MAX_RETRIES = 3

function idempotencyKeyForSquareOrder(squareOrderId: string): string {
  return `${IDEMPOTENCY_PREFIX}${squareOrderId}`
}

function isOrderCartItem(x: unknown): x is OrderCartItemSnapshot {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return typeof o.id === 'string' && typeof o.name === 'string' && typeof o.price === 'number'
}

function normalizeCartItems(raw: unknown): OrderCartItemSnapshot[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isOrderCartItem) as OrderCartItemSnapshot[]
}

function normalizeDelivery(raw: unknown): DeliverySnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Record<string, unknown>
  return {
    firstName: typeof d.firstName === 'string' ? d.firstName : undefined,
    lastName: typeof d.lastName === 'string' ? d.lastName : undefined,
    address: typeof d.address === 'string' ? d.address : undefined,
    addressLine2: typeof d.addressLine2 === 'string' ? d.addressLine2 : undefined,
    city: typeof d.city === 'string' ? d.city : undefined,
    state: typeof d.state === 'string' ? d.state : undefined,
    zip: typeof d.zip === 'string' ? d.zip : undefined,
    phone: typeof d.phone === 'string' ? d.phone : undefined,
    countryCode: typeof d.countryCode === 'string' ? d.countryCode : undefined,
  }
}

export interface SubmitProdigiFulfillmentInput {
  squareOrderId: string
  /** If omitted, loaded from `orders` via service client (webhook path). */
  cartItems?: OrderCartItemSnapshot[]
  customerEmail?: string | null
  customerName?: string | null
  customerPhone?: string | null
  deliveryDetails?: DeliverySnapshot | null
  currency?: string
}

async function loadMappingsForCart(
  lines: OrderCartItemSnapshot[]
): Promise<{
  byVariantId: Map<string, VariantFulfillmentMappingRow>
  bySku: Map<string, VariantFulfillmentMappingRow>
}> {
  const supabase = createServiceClient()
  const variantIds = [...new Set(lines.map((l) => l.variantId).filter(Boolean) as string[])]
  const skus = [...new Set(lines.map((l) => l.variantSku?.trim()).filter(Boolean) as string[])]

  const byVariantId = new Map<string, VariantFulfillmentMappingRow>()
  const bySku = new Map<string, VariantFulfillmentMappingRow>()

  if (variantIds.length > 0) {
    const { data: rows, error } = await supabase
      .from('variant_fulfillment_mappings')
      .select('variant_id, prodigi_sku, shipping_method, sizing, attributes, asset_print_area')
      .in('variant_id', variantIds)
      .eq('is_active', true)

    if (error) {
      throw new Error(`Failed to load Prodigi mappings by variant: ${error.message}`)
    }
    for (const row of rows || []) {
      const m = row as VariantFulfillmentMappingRow
      byVariantId.set(m.variant_id, {
        ...m,
        attributes: (m.attributes as Record<string, unknown>) || {},
      })
    }
  }

  if (skus.length > 0) {
    const { data: variants, error: vErr } = await supabase
      .from('variants')
      .select('id, sku')
      .in('sku', skus)

    if (vErr) {
      throw new Error(`Failed to resolve variants by SKU: ${vErr.message}`)
    }

    const idBySku = new Map<string, string>()
    for (const v of variants || []) {
      if (v.sku && v.id) idBySku.set(v.sku, v.id)
    }

    const resolvedIds = [...new Set([...idBySku.values()])]
    if (resolvedIds.length === 0) {
      return { byVariantId, bySku }
    }

    const { data: rows, error } = await supabase
      .from('variant_fulfillment_mappings')
      .select('variant_id, prodigi_sku, shipping_method, sizing, attributes, asset_print_area')
      .in('variant_id', resolvedIds)
      .eq('is_active', true)

    if (error) {
      throw new Error(`Failed to load Prodigi mappings for SKUs: ${error.message}`)
    }

    for (const row of rows || []) {
      const m = row as VariantFulfillmentMappingRow
      byVariantId.set(m.variant_id, {
        ...m,
        attributes: (m.attributes as Record<string, unknown>) || {},
      })
    }

    for (const sku of skus) {
      const vid = idBySku.get(sku)
      if (vid) {
        const mapRow = byVariantId.get(vid)
        if (mapRow) bySku.set(sku, mapRow)
      }
    }
  }

  return { byVariantId, bySku }
}

/**
 * After a Square order is paid, create a Prodigi order when cart lines match
 * `variant_fulfillment_mappings`. Idempotent per `square_order_id`.
 */
export async function submitProdigiFulfillment(
  input: SubmitProdigiFulfillmentInput
): Promise<{ ok: boolean; skipped?: boolean; reason?: string; prodigiOrderId?: string }> {
  let supabase: ReturnType<typeof createServiceClient>
  try {
    supabase = createServiceClient()
  } catch (e) {
    console.warn('[Prodigi] Service client unavailable:', e)
    return { ok: false, skipped: true, reason: 'supabase_service_not_configured' }
  }

  const idempotencyKey = idempotencyKeyForSquareOrder(input.squareOrderId)

  let cartItems = input.cartItems
  let customerEmail = input.customerEmail
  let customerName = input.customerName
  let customerPhone = input.customerPhone
  let deliveryDetails = input.deliveryDetails
  let currency = input.currency || 'USD'

  if (!cartItems || cartItems.length === 0) {
    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .select(
        'cart_items, customer_email, customer_name, customer_phone, delivery_details, currency'
      )
      .eq('square_order_id', input.squareOrderId)
      .maybeSingle()

    if (orderErr) {
      console.error('[Prodigi] Failed to load order:', orderErr)
      return { ok: false, skipped: true, reason: 'order_load_failed' }
    }
    if (!orderRow) {
      return { ok: false, skipped: true, reason: 'order_not_found' }
    }

    cartItems = normalizeCartItems(orderRow.cart_items)
    customerEmail = customerEmail ?? orderRow.customer_email
    customerName = customerName ?? orderRow.customer_name
    customerPhone = customerPhone ?? orderRow.customer_phone
    deliveryDetails = deliveryDetails ?? normalizeDelivery(orderRow.delivery_details)
    currency = orderRow.currency || currency
  }

  const lines = cartItems || []

  let byVariantId: Map<string, VariantFulfillmentMappingRow>
  let bySku: Map<string, VariantFulfillmentMappingRow>
  try {
    const maps = await loadMappingsForCart(lines)
    byVariantId = maps.byVariantId
    bySku = maps.bySku
  } catch (e) {
    console.error('[Prodigi] mapping load error:', e)
    return { ok: false, reason: 'mapping_load_failed' }
  }

  const hasResolvableLine = lines.some(
    (l) =>
      (l.variantId && byVariantId.has(l.variantId)) ||
      (l.variantSku && bySku.has(l.variantSku.trim()))
  )

  if (!hasResolvableLine) {
    await supabase.from('prodigi_orders').upsert(
      {
        square_order_id: input.squareOrderId,
        idempotency_key: idempotencyKey,
        status: 'skipped',
        outcome: null,
        stage: null,
        last_error: null,
        request_payload: null,
        response_payload: { reason: 'no_mapped_print_lines' },
        retry_count: 0,
      },
      { onConflict: 'square_order_id' }
    )
    return { ok: true, skipped: true, reason: 'no_mapped_print_lines' }
  }

  if (!getProdigiApiKey()) {
    console.warn('[Prodigi] PRODIGI_API_KEY not set — cannot submit fulfillment')
    await supabase.from('prodigi_orders').upsert(
      {
        square_order_id: input.squareOrderId,
        idempotency_key: idempotencyKey,
        status: 'failed',
        last_error: 'PRODIGI_API_KEY is not configured',
        request_payload: null,
        response_payload: null,
        retry_count: 0,
      },
      { onConflict: 'square_order_id' }
    )
    return { ok: false, skipped: true, reason: 'prodigi_not_configured' }
  }

  const { data: existing } = await supabase
    .from('prodigi_orders')
    .select('id, status, prodigi_order_id, retry_count')
    .eq('square_order_id', input.squareOrderId)
    .maybeSingle()

  if (existing?.status === 'submitted' && existing.prodigi_order_id) {
    return { ok: true, prodigiOrderId: existing.prodigi_order_id }
  }

  if (existing?.status === 'submitted') {
    return { ok: true }
  }

  const retries = existing?.retry_count ?? 0
  if (existing?.status === 'failed' && retries >= MAX_RETRIES) {
    return { ok: false, reason: 'max_retries_exceeded' }
  }

  let body: ReturnType<typeof buildProdigiCreateOrderRequest>
  try {
    body = buildProdigiCreateOrderRequest({
      squareOrderId: input.squareOrderId,
      idempotencyKey,
      currency,
      customerName,
      customerEmail,
      customerPhone,
      delivery: deliveryDetails,
      cartItems: lines,
      mappingsByVariantId: byVariantId,
      mappingsBySku: bySku,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    await supabase.from('prodigi_orders').upsert(
      {
        square_order_id: input.squareOrderId,
        idempotency_key: idempotencyKey,
        status: 'failed',
        last_error: msg,
        request_payload: null,
        response_payload: null,
        retry_count: retries + 1,
      },
      { onConflict: 'square_order_id' }
    )
    return { ok: false, reason: 'build_payload_failed' }
  }

  const requestPayload = JSON.parse(JSON.stringify(body)) as Record<string, unknown>

  await supabase.from('prodigi_orders').upsert(
    {
      square_order_id: input.squareOrderId,
      idempotency_key: idempotencyKey,
      status: 'pending',
      last_error: null,
      request_payload: requestPayload,
      retry_count: retries,
    },
    { onConflict: 'square_order_id' }
  )

  try {
    const res = await prodigiCreateOrder(body)
    const prodigiOrderId = res.order?.id

    await supabase
      .from('prodigi_orders')
      .update({
        status: 'submitted',
        outcome: res.outcome,
        stage: res.order?.status?.stage ?? null,
        prodigi_order_id: prodigiOrderId ?? null,
        response_payload: JSON.parse(JSON.stringify(res)) as Record<string, unknown>,
        last_error: null,
        retry_count: retries,
      })
      .eq('square_order_id', input.squareOrderId)

    return { ok: true, prodigiOrderId: prodigiOrderId ?? undefined }
  } catch (e) {
    const msg =
      e instanceof ProdigiApiError ? e.message : e instanceof Error ? e.message : String(e)
    const errBody =
      e instanceof ProdigiApiError && e.body
        ? (JSON.parse(JSON.stringify(e.body)) as Record<string, unknown>)
        : null

    await supabase
      .from('prodigi_orders')
      .update({
        status: 'failed',
        last_error: msg,
        response_payload: errBody,
        retry_count: retries + 1,
      })
      .eq('square_order_id', input.squareOrderId)

    console.error('[Prodigi] create order failed:', msg)
    return { ok: false, reason: 'prodigi_api_error' }
  }
}
