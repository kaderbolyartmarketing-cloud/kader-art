/**
 * Backfill print size catalog dimensions and remap product metadata to size IDs.
 *
 * Usage: npx tsx scripts/migrate-print-sizes.ts
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
 */

import { createClient } from '@supabase/supabase-js'
import {
  backfillCatalogDimensions,
  migratePrintOptionsToSizeIds,
  parsePrintSizeCatalog,
  PRINT_SIZE_CATALOG_SETTING_KEY,
  type PrintSizeDefinition,
} from '../src/lib/products/print-sizes'
import { metadataToPrintPricePayload, printPricePayloadToFormMaps } from '../src/lib/products/print-pricing'
import { metadataToPrintBundle } from '../src/lib/products/print-bundle'
import type { PrintOptionsShape } from '../src/lib/products/print-options-availability'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env: ${name}`)
  return value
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
  const supabase = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'))

  const { data: setting, error: settingError } = await supabase
    .from('site_settings')
    .select('setting_value')
    .eq('setting_key', PRINT_SIZE_CATALOG_SETTING_KEY)
    .maybeSingle()

  if (settingError) throw settingError

  const catalog = backfillCatalogDimensions(parsePrintSizeCatalog(setting?.setting_value))
  const { error: catalogSaveError } = await supabase
    .from('site_settings')
    .upsert({
      setting_key: PRINT_SIZE_CATALOG_SETTING_KEY,
      setting_value: catalog,
      setting_type: 'json',
      description: 'Global print size catalog with structured width/height/unit',
    })

  if (catalogSaveError) throw catalogSaveError
  console.log(`Catalog: saved ${catalog.length} sizes with structured dimensions.`)

  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id, slug, title, metadata')
    .eq('is_print', true)

  if (productsError) throw productsError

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
          catalog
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
        collectUnmatched(config.printOptions, catalog, unmatched)
      }
    } else if (metadata.printOptions) {
      const printOptions = parsePrintOptions(metadata.printOptions)
      const formPrices = printPricePayloadToFormMaps(metadataToPrintPricePayload(metadata))
      const migrated = migratePrintOptionsToSizeIds(printOptions, formPrices, catalog)
      const before = JSON.stringify(printOptions)
      const after = JSON.stringify(migrated.printOptions)
      if (before !== after) {
        changed = true
        metadata.printOptions = migrated.printOptions
        const payload = metadataToPrintPricePayload({ printPrices: buildPricesFromForm(migrated.printPrices) })
        if (payload) metadata.printPrices = payload
      }
      collectUnmatched(printOptions, catalog, unmatched)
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

function collectUnmatched(
  printOptions: PrintOptionsShape,
  catalog: PrintSizeDefinition[],
  unmatched: Set<string>
) {
  for (const material of ['canvas', 'paper'] as const) {
    for (const frame of ['fullFrame', 'scrollFrame', 'noFrame'] as const) {
      for (const key of printOptions[material][frame]) {
        const found = catalog.some(
          (s) => s.id === key || s.label?.toLowerCase() === key.toLowerCase()
        )
        if (!found) unmatched.add(key)
      }
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
