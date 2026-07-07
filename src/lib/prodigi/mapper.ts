import type {
  ProdigiCreateOrderRequest,
  ProdigiOrderItemInput,
  ProdigiRecipient,
  ProdigiShippingMethod,
  ProdigiSizingMode,
} from './types'

/** Cart line as stored on `orders.cart_items` (JSON). */
export interface OrderCartItemSnapshot {
  id: string
  name: string
  price: number
  quantity: number
  size?: string
  material?: string
  image?: string
  isPrint?: boolean
  variantId?: string
  productId?: string
  variantSku?: string
  frameType?: string
  printMaterial?: string
  sizeLabel?: string
  printEdition?: 'pair' | 'individual'
  printPanelId?: string
  printPanelLabel?: string
  /** @deprecated legacy carts */
  printSide?: 'homme' | 'femme'
  assetUrl?: string
}

export interface DeliverySnapshot {
  firstName?: string
  lastName?: string
  address?: string
  /** Optional second line (apartment, suite, building, etc.). */
  addressLine2?: string
  city?: string
  state?: string
  zip?: string
  phone?: string
  countryCode?: string
}

export interface VariantFulfillmentMappingRow {
  variant_id: string
  prodigi_sku: string
  shipping_method: string
  sizing: string
  attributes: Record<string, unknown>
  asset_print_area: string
}

function toAttributeStrings(attributes: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(attributes)) {
    if (v === undefined || v === null) continue
    out[k] = typeof v === 'string' ? v : String(v)
  }
  return out
}

/**
 * Turn a possibly-relative image URL into an absolute URL for Prodigi asset download.
 */
export function resolvePrintAssetUrl(item: OrderCartItemSnapshot): string | null {
  const raw = (item.assetUrl || item.image || '').trim()
  if (!raw) return null
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    ''
  if (!base) return raw.startsWith('/') ? raw : `/${raw}`.replace(/^\/+/, '/')
  const origin = base.replace(/\/$/, '')
  const path = raw.startsWith('/') ? raw : `/${raw}`
  return `${origin}${path}`
}

export function buildRecipient(args: {
  customerName?: string | null
  customerEmail?: string | null
  customerPhone?: string | null
  delivery: DeliverySnapshot | null | undefined
}): ProdigiRecipient {
  const d = args.delivery || {}
  const first = (d.firstName || '').trim()
  const last = (d.lastName || '').trim()
  const fromDelivery = [first, last].filter(Boolean).join(' ').trim()
  const name =
    (args.customerName && args.customerName.trim()) ||
    fromDelivery ||
    'Customer'

  const line1 = (d.address || '').trim()
  if (!line1) {
    throw new Error('Delivery address (line1) is required for Prodigi fulfillment')
  }

  const line2Raw = (d.addressLine2 || '').trim()
  const line2 = line2Raw ? line2Raw : null

  const townOrCity = (d.city || '').trim()
  if (!townOrCity) {
    throw new Error('Delivery city is required for Prodigi fulfillment')
  }

  const postalOrZipCode = (d.zip || '').trim()
  if (!postalOrZipCode) {
    throw new Error('Delivery postal/zip code is required for Prodigi fulfillment')
  }

  const countryCode = ((d.countryCode || 'US').trim() || 'US').toUpperCase().slice(0, 2)

  return {
    name,
    email: args.customerEmail?.trim() || null,
    phoneNumber: (d.phone || args.customerPhone || '').trim() || null,
    address: {
      line1,
      line2,
      townOrCity,
      stateOrCounty: (d.state || '').trim() || null,
      postalOrZipCode,
      countryCode,
    },
  }
}

function assertShippingMethod(s: string): ProdigiShippingMethod {
  const allowed: ProdigiShippingMethod[] = [
    'Budget',
    'Standard',
    'StandardPlus',
    'Express',
    'Overnight',
  ]
  if (allowed.includes(s as ProdigiShippingMethod)) return s as ProdigiShippingMethod
  return 'Standard'
}

export function buildProdigiCreateOrderRequest(args: {
  squareOrderId: string
  idempotencyKey: string
  currency?: string
  customerName?: string | null
  customerEmail?: string | null
  customerPhone?: string | null
  delivery: DeliverySnapshot | null | undefined
  cartItems: OrderCartItemSnapshot[]
  /** Map key: variant_id OR variantSku string */
  mappingsByVariantId: Map<string, VariantFulfillmentMappingRow>
  mappingsBySku: Map<string, VariantFulfillmentMappingRow>
}): ProdigiCreateOrderRequest {
  const recipient = buildRecipient({
    customerName: args.customerName,
    customerEmail: args.customerEmail,
    customerPhone: args.customerPhone,
    delivery: args.delivery,
  })

  const items: ProdigiOrderItemInput[] = []
  let shippingMethod: ProdigiShippingMethod = 'Standard'
  const lineDetails: Array<{
    id: string
    printEdition?: string
    printPanelId?: string
    printPanelLabel?: string
    printSide?: string
    frameType?: string
    printMaterial?: string
    sizeLabel?: string
  }> = []

  for (const line of args.cartItems) {
    const mapping =
      (line.variantId && args.mappingsByVariantId.get(line.variantId)) ||
      (line.variantSku && args.mappingsBySku.get(line.variantSku.trim()))

    if (!mapping) continue

    if (line.printEdition || line.printPanelId || line.printSide) {
      lineDetails.push({
        id: line.id,
        ...(line.printEdition && { printEdition: line.printEdition }),
        ...(line.printPanelId && { printPanelId: line.printPanelId }),
        ...(line.printPanelLabel && { printPanelLabel: line.printPanelLabel }),
        ...(line.printSide && { printSide: line.printSide }),
        ...(line.frameType && { frameType: line.frameType }),
        ...(line.printMaterial && { printMaterial: line.printMaterial }),
        ...(line.sizeLabel && { sizeLabel: line.sizeLabel }),
      })
    }

    const url = resolvePrintAssetUrl(line)
    if (!url) {
      throw new Error(`Missing printable asset URL for line: ${line.name || line.id}`)
    }

    if (items.length === 0) {
      shippingMethod = assertShippingMethod(mapping.shipping_method)
    }

    const qty = Math.max(1, Math.floor(Number(line.quantity) || 1))
    const unitPrice = Number(line.price)
    const totalLine = Number.isFinite(unitPrice) ? (unitPrice * qty).toFixed(2) : undefined

    items.push({
      merchantReference: line.id,
      sku: mapping.prodigi_sku,
      copies: qty,
      sizing: (mapping.sizing || 'fillPrintArea') as ProdigiSizingMode,
      attributes: toAttributeStrings(mapping.attributes || {}),
      ...(totalLine
        ? {
            recipientCost: {
              amount: totalLine,
              currency: (args.currency || 'USD').toUpperCase(),
            },
          }
        : {}),
      assets: [
        {
          printArea: mapping.asset_print_area || 'default',
          url,
        },
      ],
    })
  }

  if (items.length === 0) {
    throw new Error('No cart lines resolved to Prodigi SKU mappings')
  }

  return {
    merchantReference: args.squareOrderId,
    shippingMethod,
    idempotencyKey: args.idempotencyKey,
    recipient,
    items,
    metadata: {
      source: 'kader-v3',
      square_order_id: args.squareOrderId,
      ...(lineDetails.length > 0 ? { cart_line_details: lineDetails } : {}),
    },
  }
}
