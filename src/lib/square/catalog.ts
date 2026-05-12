import { SQUARE_CONFIG } from './checkout'

/** Match Square Catalog List docs / token compatibility (see List Catalog in Square reference). */
const SQUARE_CATALOG_API_VERSION = process.env.SQUARE_API_VERSION?.trim() || '2026-01-22'

export function getSquareConnectBaseUrl(environment: 'sandbox' | 'production'): string {
  return environment === 'production'
    ? 'https://connect.squareup.com'
    : 'https://connect.squareupsandbox.com'
}

/** One flattened row for admin UI (Square ITEM + variation pricing when available). */
export interface SquareCatalogItemRow {
  itemId: string
  itemName: string
  description?: string
  variationId: string
  variationName: string
  sku?: string
  /** Price in dollars for display */
  priceDollars?: number
  currency?: string
}

interface CatalogMoney {
  amount?: number
  currency?: string
}

interface RawCatalogObject {
  type?: string
  id?: string
  item_data?: {
    name?: string
    description?: string
    variations?: RawCatalogObject[]
  }
  item_variation_data?: {
    name?: string
    sku?: string
    price_money?: CatalogMoney
  }
}

function moneyToDollars(m?: CatalogMoney): number | undefined {
  if (!m || typeof m.amount !== 'number') return undefined
  return Math.round(m.amount) / 100
}

/**
 * List Square Catalog objects for the Item Library via GET /v2/catalog/list (same pattern as Square docs).
 * Requests ITEM + ITEM_VARIATION so variation SKUs/prices resolve on each page. Paginates via cursor.
 *
 * `limit` is accepted for API compatibility but List Catalog page size is controlled by Square (see reference).
 */
export async function fetchSquareCatalogItemRows(options: {
  accessToken: string
  environment: 'sandbox' | 'production'
  cursor?: string | null
  limit?: number
}): Promise<{ rows: SquareCatalogItemRow[]; cursor: string | null }> {
  const baseUrl = getSquareConnectBaseUrl(options.environment)

  const query = new URLSearchParams()
  query.set('types', 'ITEM,ITEM_VARIATION')
  if (options.cursor) {
    query.set('cursor', options.cursor)
  }

  const response = await fetch(`${baseUrl}/v2/catalog/list`, {
    method: 'GET',
    headers: {
      'Square-Version': SQUARE_CATALOG_API_VERSION,
      Authorization: `Bearer ${options.accessToken}`,
      Accept: 'application/json',
    },
  })

  const text = await response.text()
  if (!response.ok) {
    let detail = text
    try {
      const j = JSON.parse(text) as { errors?: Array<{ detail?: string }> }
      detail = j.errors?.[0]?.detail || detail
    } catch {
      /* keep text */
    }
    throw new Error(detail || `Square catalog error ${response.status}`)
  }

  const json = JSON.parse(text) as {
    objects?: RawCatalogObject[]
    cursor?: string
  }

  const objects = json.objects ?? []

  const byId = new Map<string, RawCatalogObject>()
  for (const o of objects) {
    if (o?.id) byId.set(o.id, o)
  }

  const rows: SquareCatalogItemRow[] = []

  for (const obj of objects) {
    if (obj.type !== 'ITEM' || !obj.id || !obj.item_data?.name) continue

    const variations = obj.item_data.variations ?? []
    if (variations.length === 0) {
      rows.push({
        itemId: obj.id,
        itemName: obj.item_data.name,
        description: obj.item_data.description || undefined,
        variationId: '',
        variationName: 'Default',
      })
      continue
    }

    for (const ref of variations) {
      const vid = ref?.id
      if (!vid) continue
      const vObj = ref.item_variation_data ? ref : byId.get(vid)
      const vd = vObj?.item_variation_data
      rows.push({
        itemId: obj.id,
        itemName: obj.item_data.name,
        description: obj.item_data.description || undefined,
        variationId: vid,
        variationName: vd?.name?.trim() ? vd.name : 'Variation',
        sku: vd?.sku || undefined,
        priceDollars: moneyToDollars(vd?.price_money),
        currency: vd?.price_money?.currency || 'USD',
      })
    }
  }

  return {
    rows,
    cursor: json.cursor ?? null,
  }
}

/** Convenience: use env from checkout config (same token + environment as payments). */
export async function fetchSquareCatalogItemRowsFromEnv(options?: {
  cursor?: string | null
  limit?: number
}): Promise<{ rows: SquareCatalogItemRow[]; cursor: string | null }> {
  const token = SQUARE_CONFIG.accessToken?.trim()
  if (!token) {
    throw new Error('SQUARE_ACCESS_TOKEN is not configured')
  }
  return fetchSquareCatalogItemRows({
    accessToken: token,
    environment: SQUARE_CONFIG.environment,
    cursor: options?.cursor,
    limit: options?.limit,
  })
}
