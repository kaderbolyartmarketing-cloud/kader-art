import type { SupabaseClient } from '@supabase/supabase-js'
import {
  DEFAULT_PRINT_SIZE_CATALOG,
  normalizePrintSizeCatalogForSave,
  parsePrintSizeCatalog,
  PRINT_SIZE_CATALOG_SETTING_KEY,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'

export async function fetchPrintSizeCatalog(
  supabase: SupabaseClient
): Promise<PrintSizeDefinition[]> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('setting_value, setting_type')
    .eq('setting_key', PRINT_SIZE_CATALOG_SETTING_KEY)
    .maybeSingle()

  if (error || !data) {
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
