import type { SupabaseClient } from '@supabase/supabase-js'
import {
  DEFAULT_PRINT_SIZE_CATALOG,
  normalizePrintSizeCatalogForSave,
  parsePrintSizeCatalog,
  PRINT_SIZE_CATALOG_SETTING_KEY,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * The catalog for public pages and feeds. `site_settings` is admin-only under RLS, so a visitor's
 * (or the feed's) anonymous client cannot read it and silently gets the built-in defaults, which
 * lack custom sizes (feet sizes, decimals, custom ids). Read it with the server-only service
 * client instead; the catalog is public information (it is shown on every product page).
 */
export async function fetchPublicPrintSizeCatalog(): Promise<PrintSizeDefinition[]> {
  try {
    return await fetchPrintSizeCatalog(createServiceClient())
  } catch (error) {
    console.error('[print sizes] could not load the size catalog, using defaults:', error)
    return [...DEFAULT_PRINT_SIZE_CATALOG]
  }
}

export async function fetchPrintSizeCatalog(
  supabase: SupabaseClient
): Promise<PrintSizeDefinition[]> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('setting_value, setting_type')
    .eq('setting_key', PRINT_SIZE_CATALOG_SETTING_KEY)
    .maybeSingle()

  if (error || !data) {
    // Defaults are missing every custom size, so make a failed read visible instead of silent.
    console.warn(
      '[print sizes] size catalog not readable, using defaults:',
      error?.message ?? 'no row returned (RLS or missing row)'
    )
    return [...DEFAULT_PRINT_SIZE_CATALOG]
  }

  if (data.setting_type === 'json' && data.setting_value) {
    return parsePrintSizeCatalog(data.setting_value)
  }

  return parsePrintSizeCatalog(data.setting_value)
}

export async function savePrintSizeCatalog(
  supabase: SupabaseClient,
  sizes: PrintSizeDefinition[],
  updatedBy: string
): Promise<{ error: string | null }> {
  const normalized = normalizePrintSizeCatalogForSave(sizes)
  const { error } = await supabase.from('site_settings').upsert(
    {
      setting_key: PRINT_SIZE_CATALOG_SETTING_KEY,
      setting_value: JSON.stringify(normalized),
      setting_type: 'json',
      description: 'Global print size labels for admin product forms and storefront options',
      updated_by: updatedBy,
    },
    { onConflict: 'setting_key' }
  )

  if (error) return { error: error.message }
  return { error: null }
}
