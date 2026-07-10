import { createClient } from '@/lib/supabase/server'
import {
  resolveChildCategoryId,
  resolveRootCategoryIdForSlug,
} from '@/lib/storefront/load-gallery-products'

export type CategoryMeta = {
  id: string
  slug: string
  name: string
  description: string
}

type Supabase = Awaited<ReturnType<typeof createClient>>

export async function loadRootCategoryMeta(
  supabase: Supabase,
  topLevelSlug: string
): Promise<CategoryMeta | null> {
  const id = await resolveRootCategoryIdForSlug(supabase, topLevelSlug)
  if (!id) return null

  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name, description')
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null

  return {
    id: data.id,
    slug: String(data.slug),
    name: String(data.name || data.slug),
    description: String(data.description ?? '').trim(),
  }
}

export async function loadChildCategoryMeta(
  supabase: Supabase,
  parentTopLevelSlug: string,
  childSlug: string
): Promise<{ parent: CategoryMeta; child: CategoryMeta } | null> {
  const parent = await loadRootCategoryMeta(supabase, parentTopLevelSlug)
  if (!parent) return null

  const childId = await resolveChildCategoryId(supabase, parentTopLevelSlug, childSlug)
  if (!childId) return null

  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name, description')
    .eq('id', childId)
    .maybeSingle()

  if (error || !data) return null

  return {
    parent,
    child: {
      id: data.id,
      slug: String(data.slug),
      name: String(data.name || data.slug),
      description: String(data.description ?? '').trim(),
    },
  }
}

export async function rootCategoryHasChildren(
  supabase: Supabase,
  topLevelSlug: string
): Promise<boolean> {
  const parentId = await resolveRootCategoryIdForSlug(supabase, topLevelSlug)
  if (!parentId) return false

  const { data, error } = await supabase
    .from('categories')
    .select('id')
    .eq('parent_id', parentId)
    .limit(1)

  if (error) {
    if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
      return false
    }
    console.error('rootCategoryHasChildren:', error)
    return false
  }

  return (data?.length ?? 0) > 0
}
