/**
 * PostgREST embeds `inventory` as a single object for the 1:1 variant→inventory row,
 * but some code assumed an array. Normalize both shapes.
 */
export type InventoryEmbed = {
  quantity: number
  low_stock_threshold?: number | null
}

export function getVariantInventory(inv: unknown): InventoryEmbed | null {
  if (inv == null) return null
  if (Array.isArray(inv)) {
    const row = inv[0] as InventoryEmbed | undefined
    return row ?? null
  }
  if (typeof inv === 'object' && inv !== null && 'quantity' in inv) {
    return inv as InventoryEmbed
  }
  return null
}
