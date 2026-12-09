import { promises as fs } from 'node:fs'
import path from 'node:path'
import { parse } from 'csv-parse/sync'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseServiceConfig } from '../src/lib/supabase/service-env'
import {
  injectImageUrlsFromLookup,
  normalizedImportHeaders,
  transformSquarespaceRows,
  type NormalizedImportRow,
  type SquarespaceRow,
} from '../src/lib/migration/squarespace'

interface CliOptions {
  input: string
  output: string
  dryRun: boolean
  imagesDir?: string
}

function parseArgs(argv: string[]): CliOptions {
  const opts: Partial<CliOptions> = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--input') opts.input = argv[++i]
    else if (arg === '--output') opts.output = argv[++i]
    else if (arg === '--images-dir') opts.imagesDir = argv[++i]
    else if (arg === '--dry-run') opts.dryRun = true
  }

  if (!opts.input || !opts.output) {
    throw new Error(
      'Usage: npm run migrate:squarespace -- --input <path.csv> --output <normalized.csv> [--images-dir <dir>] [--dry-run]'
    )
  }

  return {
    input: opts.input,
    output: opts.output,
    imagesDir: opts.imagesDir,
    dryRun: !!opts.dryRun,
  }
}

function csvEscape(value: string): string {
  const safe = value ?? ''
  if (safe.includes('"') || safe.includes(',') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

function toCsv(rows: NormalizedImportRow[]): string {
  const headerLine = normalizedImportHeaders.join(',')
  const body = rows
    .map((row) => normalizedImportHeaders.map((h) => csvEscape(String(row[h] ?? ''))).join(','))
    .join('\n')
  return `${headerLine}\n${body}\n`
}

function sanitizePathSegment(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

async function uploadImagesForMissingRows(
  rows: NormalizedImportRow[],
  imagesDir: string
): Promise<Record<string, string[]>> {
  const serviceConfig = getSupabaseServiceConfig()
  if (!serviceConfig) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY')
  }

  const bucket = process.env.SUPABASE_PRODUCT_IMAGES_BUCKET || 'product-images'
  const supabase = createClient(serviceConfig.url, serviceConfig.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const allFiles = await fs.readdir(imagesDir)
  const lookup: Record<string, string[]> = {}

  for (const row of rows) {
    if (row.image_urls || lookup[row.product_slug]) continue
    const prefix = sanitizePathSegment(row.product_slug)
    const matches = allFiles.filter((f) => sanitizePathSegment(f).startsWith(prefix))
    if (matches.length === 0) continue

    const urls: string[] = []
    for (const fileName of matches) {
      const fullPath = path.join(imagesDir, fileName)
      const data = await fs.readFile(fullPath)
      const objectPath = `products/${prefix}/${Date.now()}-${sanitizePathSegment(fileName)}`
      const { error } = await supabase.storage.from(bucket).upload(objectPath, data, {
        upsert: false,
      })
      if (error) throw new Error(`Failed uploading "${fileName}": ${error.message}`)

      const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(objectPath)
      if (publicData.publicUrl) urls.push(publicData.publicUrl)
    }
    if (urls.length > 0) lookup[row.product_slug] = urls
  }

  return lookup
}

async function run() {
  const options = parseArgs(process.argv.slice(2))
  const rawCsv = await fs.readFile(options.input, 'utf8')
  const sourceRows = parse(rawCsv, { columns: true, skip_empty_lines: true, trim: true }) as SquarespaceRow[]

  let rows = transformSquarespaceRows(sourceRows)

  if (options.imagesDir) {
    const lookup = await uploadImagesForMissingRows(rows, options.imagesDir)
    rows = injectImageUrlsFromLookup(rows, lookup)
  }

  const missingRequired = rows.filter((row) => !row.product_slug || !row.product_title || !row.sku).length

  console.log(
    JSON.stringify(
      {
        sourceRows: sourceRows.length,
        normalizedRows: rows.length,
        missingRequired,
        dryRun: options.dryRun,
      },
      null,
      2
    )
  )

  if (!options.dryRun) {
    await fs.writeFile(options.output, toCsv(rows), 'utf8')
    console.log(`Wrote normalized CSV to ${options.output}`)
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})

