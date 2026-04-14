import {
  resolveChildCategoryId,
  resolveRootCategoryIdForSlug,
} from '@/lib/storefront/load-gallery-products'
import type { createClient } from '@/lib/supabase/server'
import type { CSVRow } from './csv'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

function titleCaseFromSlug(slug: string): string {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

/**
 * Resolves category IDs for one import row: optional top/sub pair plus legacy pipe-separated slugs.
 * Returns an error message when the row cannot be resolved (ambiguous slug, unknown hierarchy, etc.).
 */
export async function resolveCsvRowCategoryIds(
  supabase: SupabaseServerClient,
  validatedRow: Pick<CSVRow, 'top_category_slug' | 'subcategory_slug' | 'category_slugs'>
): Promise<{ categoryIds: string[]; error: string | null }> {
  const ids: string[] = []
  const top = validatedRow.top_category_slug
  const sub = validatedRow.subcategory_slug

  if (sub && !top) {
    return { categoryIds: [], error: 'subcategory_slug requires top_category_slug' }
  }

  if (top && sub) {
    const id = await resolveChildCategoryId(supabase, top, sub)
    if (!id) {
      return {
        categoryIds: [],
        error: `Unknown subcategory "${sub}" under top-level "${top}". Check slugs in Categories (sub-collections must exist under that area).`,
      }
    }
    ids.push(id)
  } else if (top && !sub) {
    const id = await resolveRootCategoryIdForSlug(supabase, top)
    if (!id) {
      return { categoryIds: [], error: `Unknown top-level category "${top}".` }
    }
    ids.push(id)
  }

  for (const categorySlug of validatedRow.category_slugs) {
    const { data, error } = await supabase
      .from('categories')
      .select('id, parent_id')
      .eq('slug', categorySlug)

    if (error) {
      if (error.code === '42703' || String(error.message || '').includes('parent_id')) {
        const { data: rows } = await supabase.from('categories').select('id').eq('slug', categorySlug)
        if (!rows?.length) {
          const { data: created, error: insErr } = await supabase
            .from('categories')
            .insert({ slug: categorySlug, name: titleCaseFromSlug(categorySlug) })
            .select('id')
            .single()
          if (insErr || !created) {
            return {
              categoryIds: [],
              error: `Failed to create category ${categorySlug}: ${insErr?.message ?? 'unknown error'}`,
            }
          }
          ids.push(created.id)
        } else if (rows.length === 1) {
          ids.push(rows[0].id)
        } else {
          return {
            categoryIds: [],
            error: `Ambiguous category slug "${categorySlug}" (${rows.length} matches). Use top_category_slug and subcategory_slug.`,
          }
        }
        continue
      }
      return { categoryIds: [], error: `Failed to look up category "${categorySlug}": ${error.message}` }
    }

    if (!data?.length) {
      const { data: newCategory, error: categoryError } = await supabase
        .from('categories')
        .insert({
          slug: categorySlug,
          name: titleCaseFromSlug(categorySlug),
        })
        .select('id')
        .single()

      if (categoryError || !newCategory) {
        return {
          categoryIds: [],
          error: `Failed to create category ${categorySlug}: ${categoryError?.message ?? 'unknown error'}`,
        }
      }
      ids.push(newCategory.id)
      continue
    }

    if (data.length === 1) {
      ids.push(data[0].id)
      continue
    }

    return {
      categoryIds: [],
      error: `Ambiguous category slug "${categorySlug}" (${data.length} matches). Use top_category_slug and subcategory_slug to pick the collection.`,
    }
  }

  return { categoryIds: [...new Set(ids)], error: null }
}
