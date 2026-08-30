import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'
import { getFaqTreeForAdmin } from '@/lib/supabase/faq'

/** Sentinel that matches no row, so "delete everything else" stays an explicit filter. */
const NO_MATCH_UUID = '00000000-0000-0000-0000-000000000000'

const itemSchema = z.object({
  // Absent for rows added in the editor and not yet saved.
  id: z.string().uuid().optional(),
  question: z.string().trim().min(1, 'Every question needs text'),
  answer: z.string().trim().min(1, 'Every question needs an answer'),
  priority: z.enum(['High', 'Medium', 'Low']).nullable().optional(),
  sourceUrl: z.string().trim().max(2000).nullable().optional(),
  isPublished: z.boolean(),
})

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(1, 'Every category needs a slug')
    .regex(/^[a-z0-9-]+$/, 'Category slugs may only use lowercase letters, numbers, and dashes'),
  name: z.string().trim().min(1, 'Every category needs a name'),
  items: z.array(itemSchema),
})

const bodySchema = z.object({
  categories: z.array(categorySchema),
})

type CategoryPayload = z.infer<typeof categorySchema>

function errorResponse(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback
  if (message.includes('Admin access required')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (message.includes('permission')) {
    return NextResponse.json({ error: message }, { status: 403 })
  }
  return NextResponse.json({ error: message }, { status: 500 })
}

function findDuplicateIssue(categories: CategoryPayload[]): string | null {
  const slugs = new Set<string>()
  for (const category of categories) {
    if (slugs.has(category.slug)) {
      return `Two categories share the slug "${category.slug}"`
    }
    slugs.add(category.slug)

    const questions = new Set<string>()
    for (const item of category.items) {
      const key = item.question.toLowerCase()
      if (questions.has(key)) {
        return `"${category.name}" has the same question twice`
      }
      questions.add(key)
    }
  }
  return null
}

export async function GET() {
  try {
    await requireAdmin({ pageKey: 'content' })
    const categories = await getFaqTreeForAdmin()
    return NextResponse.json({ categories })
  } catch (error) {
    return errorResponse(error, 'Failed to load FAQ content')
  }
}

/**
 * Saves the whole FAQ tree at once. Existing rows are updated by id so that a
 * reworded question keeps its row, new rows are inserted, and anything the
 * editor no longer contains is deleted.
 */
export async function PUT(request: NextRequest) {
  try {
    await requireAdmin({ pageKey: 'content' })

    const json = await request.json().catch(() => null)
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid FAQ payload' },
        { status: 400 }
      )
    }

    const { categories } = parsed.data
    const duplicateIssue = findDuplicateIssue(categories)
    if (duplicateIssue) {
      return NextResponse.json({ error: duplicateIssue }, { status: 400 })
    }

    const supabase = await createClient()
    const categoryIdBySlug = new Map<string, string>()

    const existingCategories = categories
      .map((category, index) => ({ category, index }))
      .filter((entry) => Boolean(entry.category.id))
    const newCategories = categories
      .map((category, index) => ({ category, index }))
      .filter((entry) => !entry.category.id)

    if (existingCategories.length > 0) {
      const { error } = await supabase.from('faq_categories').upsert(
        existingCategories.map(({ category, index }) => ({
          id: category.id!,
          slug: category.slug,
          name: category.name,
          sort_order: index,
        }))
      )
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      existingCategories.forEach(({ category }) => {
        categoryIdBySlug.set(category.slug, category.id!)
      })
    }

    if (newCategories.length > 0) {
      const { data, error } = await supabase
        .from('faq_categories')
        .insert(
          newCategories.map(({ category, index }) => ({
            slug: category.slug,
            name: category.name,
            sort_order: index,
          }))
        )
        .select('id, slug')
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      for (const row of (data ?? []) as { id: string; slug: string }[]) {
        categoryIdBySlug.set(row.slug, row.id)
      }
    }

    const keptCategoryIds = categories
      .map((category) => categoryIdBySlug.get(category.slug))
      .filter((id): id is string => Boolean(id))

    // Deleting a category cascades to its questions.
    const categoryCleanup =
      keptCategoryIds.length > 0
        ? await supabase
            .from('faq_categories')
            .delete()
            .not('id', 'in', `(${keptCategoryIds.join(',')})`)
        : await supabase.from('faq_categories').delete().neq('id', NO_MATCH_UUID)

    if (categoryCleanup.error) {
      return NextResponse.json({ error: categoryCleanup.error.message }, { status: 400 })
    }

    const rowsFor = (category: CategoryPayload, categoryId: string) =>
      category.items.map((item, index) => ({
        category_id: categoryId,
        question: item.question,
        answer: item.answer,
        priority: item.priority ?? null,
        source_url: item.sourceUrl?.trim() ? item.sourceUrl.trim() : null,
        is_published: item.isPublished,
        sort_order: index,
      }))

    const existingItemRows: (ReturnType<typeof rowsFor>[number] & { id: string })[] = []
    const newItemRows: ReturnType<typeof rowsFor> = []

    for (const category of categories) {
      const categoryId = categoryIdBySlug.get(category.slug)
      if (!categoryId) continue
      rowsFor(category, categoryId).forEach((row, index) => {
        const id = category.items[index].id
        if (id) {
          existingItemRows.push({ ...row, id })
        } else {
          newItemRows.push(row)
        }
      })
    }

    const keptItemIds: string[] = []

    if (existingItemRows.length > 0) {
      const { error } = await supabase.from('faq_items').upsert(existingItemRows)
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      keptItemIds.push(...existingItemRows.map((row) => row.id))
    }

    if (newItemRows.length > 0) {
      const { data, error } = await supabase.from('faq_items').insert(newItemRows).select('id')
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      keptItemIds.push(...((data ?? []) as { id: string }[]).map((row) => row.id))
    }

    const itemCleanup =
      keptItemIds.length > 0
        ? await supabase.from('faq_items').delete().not('id', 'in', `(${keptItemIds.join(',')})`)
        : await supabase.from('faq_items').delete().neq('id', NO_MATCH_UUID)

    if (itemCleanup.error) {
      return NextResponse.json({ error: itemCleanup.error.message }, { status: 400 })
    }

    const saved = await getFaqTreeForAdmin()
    return NextResponse.json({ categories: saved })
  } catch (error) {
    return errorResponse(error, 'Failed to save FAQ content')
  }
}
