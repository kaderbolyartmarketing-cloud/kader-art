import { createClient } from './server'
import { FAQ_SEED } from '@/app/faq/faq-seed-data'

export interface FaqItem {
  id: string
  question: string
  answer: string
  priority: string | null
  sourceUrl: string | null
  isPublished: boolean
  sortOrder: number
}

export interface FaqCategory {
  id: string
  slug: string
  name: string
  sortOrder: number
  items: FaqItem[]
}

type FaqItemRow = {
  id: string
  category_id: string
  question: string
  answer: string
  priority: string | null
  source_url: string | null
  is_published: boolean
  sort_order: number
}

type FaqCategoryRow = {
  id: string
  slug: string
  name: string
  sort_order: number
}

function toItem(row: FaqItemRow): FaqItem {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    priority: row.priority,
    sourceUrl: row.source_url,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
  }
}

async function loadTree(includeUnpublished: boolean): Promise<FaqCategory[]> {
  const supabase = await createClient()

  const [categoriesResult, itemsResult] = await Promise.all([
    supabase.from('faq_categories').select('id, slug, name, sort_order').order('sort_order'),
    includeUnpublished
      ? supabase.from('faq_items').select('*').order('sort_order')
      : supabase.from('faq_items').select('*').eq('is_published', true).order('sort_order'),
  ])

  if (categoriesResult.error) throw categoriesResult.error
  if (itemsResult.error) throw itemsResult.error

  const items = (itemsResult.data ?? []) as FaqItemRow[]

  return ((categoriesResult.data ?? []) as FaqCategoryRow[]).map((category) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    sortOrder: category.sort_order,
    items: items.filter((item) => item.category_id === category.id).map(toItem),
  }))
}

/**
 * Published FAQ content for the storefront.
 * Falls back to the launch seed so /faq never renders empty if the database
 * is unavailable or the migration has not been applied yet.
 */
export async function getFaqTree(): Promise<FaqCategory[]> {
  try {
    const tree = await loadTree(false)
    const hasContent = tree.some((category) => category.items.length > 0)
    return hasContent ? tree : faqSeedTree()
  } catch (error) {
    console.error('Error fetching FAQ content:', error)
    return faqSeedTree()
  }
}

/** Full FAQ content including unpublished questions, for the admin editor. */
export async function getFaqTreeForAdmin(): Promise<FaqCategory[]> {
  try {
    return await loadTree(true)
  } catch (error) {
    console.error('Error fetching FAQ content for admin:', error)
    return []
  }
}

/** The launch copy shaped like a database read, used as a render fallback. */
export function faqSeedTree(): FaqCategory[] {
  return FAQ_SEED.map((category, categoryIndex) => ({
    id: `seed-${category.slug}`,
    slug: category.slug,
    name: category.name,
    sortOrder: categoryIndex,
    items: category.items.map((item, itemIndex) => ({
      id: `seed-${category.slug}-${itemIndex}`,
      question: item.question,
      answer: item.answer,
      priority: item.priority,
      sourceUrl: item.sourceUrl,
      isPublished: true,
      sortOrder: itemIndex,
    })),
  }))
}
