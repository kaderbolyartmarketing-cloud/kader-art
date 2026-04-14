const US = 'US'

function parseNonNegativeCents(raw: string | undefined, fallback: number): number {
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return fallback
  return Math.round(n)
}

/** Subtotal in cents from cart line items (price is dollars). */
export function subtotalCentsFromCartItems(
  cartItems: Array<{ price: number; quantity: number }>
): number {
  return cartItems.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? Math.floor(item.quantity) : 0
    const unitCents = Math.round(item.price * 100)
    return sum + unitCents * qty
  }, 0)
}

export function normalizeCountryCode(raw: string | undefined | null): string {
  const t = (raw || US).trim().toUpperCase()
  return /^[A-Z]{2}$/.test(t) ? t : US
}

export function getDomesticShippingCents(): number {
  return parseNonNegativeCents(process.env.NEXT_PUBLIC_DOMESTIC_SHIPPING_CENTS, 0)
}

export function getInternationalShippingCents(): number {
  return parseNonNegativeCents(process.env.NEXT_PUBLIC_INTERNATIONAL_SHIPPING_CENTS, 4500)
}

export function getShippingCentsForCountry(countryCode: string | undefined | null): number {
  return normalizeCountryCode(countryCode) === US
    ? getDomesticShippingCents()
    : getInternationalShippingCents()
}
