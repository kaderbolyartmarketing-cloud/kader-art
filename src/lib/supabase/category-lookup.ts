import type { SupabaseClient } from '@supabase/supabase-js'
import type { CategoryLookupRow } from '@/lib/storefront/product-path'

function isMissingParentIdColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  if (error.code === '42703') return true
  const m = error.message
  return typeof m === 'string' && m.includes('parent_id')
}

/**
 * Loads all categories. Uses `parent_id` when the column exists (migration 015);
 * otherwise falls back to `id, slug, name` only and sets `parent_id` to null.
 */
export async function fetchCategoryLookupRows(supabase: SupabaseClient): Promise<CategoryLookupRow[]> {
  const withParent = await supabase
    .from('categories')
    .select('id, slug, name, parent_id')
    .order('name', { ascending: true })

  if (withParent.error && isMissingParentIdColumn(withParent.error)) {
    const flat = await supabase.from('categories').select('id, slug, name').order('name', { ascending: true })
    if (flat.error) {
      console.error('categories lookup (flat):', flat.error)
      return []
    }
    return (flat.data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      parent_id: null,
    }))
  }

  if (withParent.error) {
    console.error('categories lookup:', withParent.error)
    return []
  }

  return ((withParent.data ?? []) as CategoryLookupRow[]).map((c) => ({
    ...c,
    parent_id: c.parent_id ?? null,
  }))
}

/** Filter dropdown: top-level rows when hierarchy exists; otherwise every category row. */
export function rootCategoryFilterOptions(rows: CategoryLookupRow[]): { slug: string; name: string }[] {
  const hasHierarchy = rows.some((r) => r.parent_id != null)
  const list = hasHierarchy ? rows.filter((r) => !r.parent_id) : rows
  return [...list]
    .map((r) => ({ slug: r.slug, name: r.name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
