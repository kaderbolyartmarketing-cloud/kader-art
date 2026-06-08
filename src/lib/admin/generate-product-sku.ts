/** Build a unique storefront variant SKU for admin product forms. */

function slugSegment(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function toSkuSegment(value: string, maxLength = 28): string {
  const segment = value
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return (segment || 'ITEM').slice(0, maxLength)
}

function randomSuffix(length = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function generateProductSku(input: {
  title?: string
  slug?: string
  isPrint?: boolean
}): string {
  const type = input.isPrint ? 'PRINT' : 'ORIGINAL'
  const slugSource = input.slug?.trim() || slugSegment(input.title || '')
  const namePart = toSkuSegment(slugSource)
  return `KB-${type}-${namePart}-${randomSuffix()}`
}
