/**
 * Backfill print size catalog dimensions and remap product metadata to size IDs.
 *
 * Usage: npm run migrate:print-sizes
 *
 * Loads `.env.local` when present. Requires:
 * - SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SECRET_KEY (legacy SUPABASE_SERVICE_ROLE_KEY still works for now)
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseSecretKey } from '../src/lib/supabase/service-env'
import {
  backfillCatalogDimensions,
  findSizeInCatalog,
  mergeDiscoveredSizesIntoCatalog,
  migratePrintOptionsToSizeIds,
  normalizePrintSizeCatalogForSave,
  parsePrintSizeCatalog,
  PRINT_SIZE_CATALOG_SETTING_KEY,
  type PrintSizeDefinition,
} from '../src/lib/products/print-sizes'
import {
  metadataToPrintPricePayload,
  printPricePayloadToFormMaps,
  type PrintPricePayload,
} from '../src/lib/products/print-pricing'
import { metadataToPrintBundle } from '../src/lib/products/print-bundle'
import type { PrintOptionsShape } from '../src/lib/products/print-options-availability'

function loadEnvLocal() {
  try {
    const envPath = resolve(process.cwd(), '.env.local')
    const content = readFileSync(envPath, 'utf8')
    for (const line of content.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (process.env[key] === undefined) {
        process.env[key] = value
      }
    }
  } catch {
    // .env.local is optional when vars are exported in the shell
  }
}

function resolveSupabaseConfig(): { url: string; serviceKey: string } {
  loadEnvLocal()
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = getSupabaseSecretKey()
  if (!url) {
    throw new Error('Missing SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL')
  }
  if (!serviceKey) {
    throw new Error('Missing SUPABASE_SECRET_KEY')
  }
  return { url, serviceKey }
}

function parsePrintOptions(raw: unknown): PrintOptionsShape {
  const empty = {
    canvas: { fullFrame: [] as string[], scrollFrame: [] as string[], noFrame: [] as string[] },
    paper: { fullFrame: [] as string[], scrollFrame: [] as string[], noFrame: [] as string[] },
  }
  if (!raw || typeof raw !== 'object') return empty
  const row = raw as Record<string, unknown>
  const read = (material: 'canvas' | 'paper', frame: string) => {
    const mat = row[material]
    if (!mat || typeof mat !== 'object') return []
    const list = (mat as Record<string, unknown>)[frame]
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  }
  return {
    canvas: {
      fullFrame: read('canvas', 'fullFrame'),
      scrollFrame: read('canvas', 'scrollFrame'),
      noFrame: read('canvas', 'noFrame'),
    },
    paper: {
      fullFrame: read('paper', 'fullFrame'),
      scrollFrame: read('paper', 'scrollFrame'),
      noFrame: read('paper', 'noFrame'),
    },
  }
}

async function main() {
  const { url, serviceKey } = resolveSupabaseConfig()
  const supabase = createClient(url, serviceKey)

  const { data: setting, error: settingError } = await supabase
    .from('site_settings')
    .select('setting_value')
    .eq('setting_key', PRINT_SIZE_CATALOG_SETTING_KEY)
    .maybeSingle()

  if (settingError) throw settingError

  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id, slug, title, metadata')
    .eq('is_print', true)

  if (productsError) throw productsError

  const discoveredKeys = collectSizeKeysFromProducts(products ?? [])
  const catalogWithDiscovered = mergeDiscoveredSizesIntoCatalog(
    backfillCatalogDimensions(parsePrintSizeCatalog(setting?.setting_value)),
    discoveredKeys
  )
  const normalizedCatalog = normalizePrintSizeCatalogForSave(catalogWithDiscovered)
  const { error: catalogSaveError } = await supabase.from('site_settings').upsert(
    {
      setting_key: PRINT_SIZE_CATALOG_SETTING_KEY,
      setting_value: JSON.stringify(normalizedCatalog),
      setting_type: 'json',
      description: 'Global print size catalog with structured width/height/unit',
    },
    { onConflict: 'setting_key' }
  )

  if (catalogSaveError) throw catalogSaveError
  console.log(
    `Catalog: saved ${normalizedCatalog.length} sizes (${discoveredKeys.length} keys scanned from products).`
  )

  const unmatched = new Set<string>()
  let updated = 0

  for (const product of products ?? []) {
    const metadata =
      product.metadata && typeof product.metadata === 'object'
        ? ({ ...(product.metadata as Record<string, unknown>) } as Record<string, unknown>)
        : {}

    const bundle = metadataToPrintBundle(metadata)
    let changed = false

    if (bundle) {
      for (const edition of ['pair', 'individual'] as const) {
        const config = bundle[edition]
        const formPrices = printPricePayloadToFormMaps(config.printPrices)
        const migrated = migratePrintOptionsToSizeIds(
          config.printOptions,
          formPrices,
          normalizedCatalog
        )
        const before = JSON.stringify(config.printOptions)
        const after = JSON.stringify(migrated.printOptions)
        if (before !== after) {
          changed = true
          const bundleRaw =
            metadata.printBundle && typeof metadata.printBundle === 'object'
              ? ({ ...(metadata.printBundle as Record<string, unknown>) } as Record<string, unknown>)
              : {}
          const editionRaw =
            bundleRaw[edition] && typeof bundleRaw[edition] === 'object'
              ? ({ ...(bundleRaw[edition] as Record<string, unknown>) } as Record<string, unknown>)
              : {}
          editionRaw.printOptions = migrated.printOptions
          const prices = metadataToPrintPricePayload({
            printPrices: buildPricesFromForm(migrated.printPrices),
          })
          if (prices) editionRaw.printPrices = prices
          bundleRaw[edition] = editionRaw
          metadata.printBundle = bundleRaw
        }
        collectUnmatched(config.printOptions, normalizedCatalog, unmatched)
      }
    } else if (metadata.printOptions) {
      const printOptions = parsePrintOptions(metadata.printOptions)
      const formPrices = printPricePayloadToFormMaps(metadataToPrintPricePayload(metadata))
      const migrated = migratePrintOptionsToSizeIds(printOptions, formPrices, normalizedCatalog)
      const before = JSON.stringify(printOptions)
      const after = JSON.stringify(migrated.printOptions)
      if (before !== after) {
        changed = true
        metadata.printOptions = migrated.printOptions
        const payload = metadataToPrintPricePayload({ printPrices: buildPricesFromForm(migrated.printPrices) })
        if (payload) metadata.printPrices = payload
      }
      collectUnmatched(printOptions, normalizedCatalog, unmatched)
    }

    if (changed) {
      const { error } = await supabase.from('products').update({ metadata }).eq('id', product.id)
      if (error) {
        console.error(`Failed to update ${product.slug}:`, error.message)
      } else {
        updated += 1
        console.log(`Updated product: ${product.slug}`)
      }
    }
  }

  console.log(`Products updated: ${updated}`)
  if (unmatched.size > 0) {
    console.log('Unmatched size keys (review manually):')
    for (const key of unmatched) console.log(`  - ${key}`)
  }
}

function buildPricesFromForm(form: ReturnType<typeof printPricePayloadToFormMaps>) {
  const toCents = (usd: string) => Math.round(Number(usd.replace(/,/g, '')) * 100)
  const mapEntries = (rec: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(rec)
        .filter(([, v]) => v)
        .map(([k, v]) => [k, toCents(v)])
    )
  return {
    canvas: {
      fullFrame: mapEntries(form.canvas.fullFrame),
      scrollFrame: mapEntries(form.canvas.scrollFrame),
      noFrame: mapEntries(form.canvas.unframe),
    },
    paper: {
      fullFrame: mapEntries(form.paper.fullFrame),
      noFrame: mapEntries(form.paper.unframe),
    },
  }
}

function collectSizeKeysFromProducts(
  products: { metadata?: unknown }[]
): string[] {
  const keys = new Set<string>()

  const addFromPrintOptions = (raw: unknown) => {
    const options = parsePrintOptions(raw)
    for (const material of ['canvas', 'paper'] as const) {
      for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
        for (const key of options[material][frame]) keys.add(key)
      }
    }
  }

  const addFromPrintPrices = (payload: PrintPricePayload | undefined) => {
    if (!payload) return
    for (const material of ['canvas', 'paper'] as const) {
      for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
        for (const key of Object.keys(payload[material][frame])) keys.add(key)
      }
    }
  }

  for (const product of products) {
    const metadata =
      product.metadata && typeof product.metadata === 'object'
        ? (product.metadata as Record<string, unknown>)
        : null
    if (!metadata) continue

    if (metadata.printOptions) addFromPrintOptions(metadata.printOptions)
    addFromPrintPrices(metadataToPrintPricePayload(metadata))

    const bundle = metadata.printBundle
    if (bundle && typeof bundle === 'object') {
      for (const edition of ['pair', 'individual'] as const) {
        const config = (bundle as Record<string, unknown>)[edition]
        if (!config || typeof config !== 'object') continue
        const row = config as Record<string, unknown>
        if (row.printOptions) addFromPrintOptions(row.printOptions)
        addFromPrintPrices(metadataToPrintPricePayload(row))
      }
    }
  }

  return Array.from(keys)
}

function collectUnmatched(
  printOptions: PrintOptionsShape,
  catalog: PrintSizeDefinition[],
  unmatched: Set<string>
) {
  for (const material of ['canvas', 'paper'] as const) {
    for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
      for (const key of printOptions[material][frame]) {
        if (!findSizeInCatalog(key, catalog)) unmatched.add(key)
      }
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
