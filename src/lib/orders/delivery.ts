/**
 * Delivery details of an order, read from `orders.delivery_details` (the checkout's delivery
 * snapshot). Shared by the admin sales email and the admin orders page so both show the same
 * address. Pure; the stored JSON also holds Meta attribution, which is deliberately never exposed.
 */

export type OrderDelivery = {
  /** Who the parcel is for. */
  recipient: string | null
  /** Street, second line, "City, State ZIP", country: in mailing order, empty parts removed. */
  addressLines: string[]
  phone: string | null
  /** One-line "City, State, Country" for table cells. */
  summary: string
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function countryName(code: string): string {
  if (!code) return ''
  try {
    return new Intl.DisplayNames('en', { type: 'region' }).of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}

/**
 * `fallback` fills what the snapshot lacks (the order row's own name and phone columns).
 * Returns null when there is nothing to ship to or contact.
 */
export function readOrderDelivery(
  raw: unknown,
  fallback: { name?: string | null; phone?: string | null } = {}
): OrderDelivery | null {
  const d = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  const recipient = [text(d.firstName), text(d.lastName)].filter(Boolean).join(' ') || text(fallback.name)
  const city = text(d.city)
  const state = text(d.state)
  const zip = text(d.zip)
  const country = countryName(text(d.countryCode))
  const phone = text(d.phone) || text(fallback.phone)

  const cityLine = [[city, state].filter(Boolean).join(', '), zip].filter(Boolean).join(' ')
  const addressLines = [text(d.address), text(d.addressLine2), cityLine, country].filter(Boolean)

  if (addressLines.length === 0 && !phone) return null

  return {
    recipient: recipient || null,
    addressLines,
    phone: phone || null,
    summary: [city, state, country].filter(Boolean).join(', '),
  }
}

/** Plain-text block for copying into a shipping label or message. */
export function deliveryAsText(delivery: OrderDelivery): string {
  return [delivery.recipient, ...delivery.addressLines, delivery.phone].filter(Boolean).join('\n')
}
