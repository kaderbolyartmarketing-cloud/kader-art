import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'
import { fetchCategoryLookupRows } from '@/lib/supabase/category-lookup'
import CategoryEditForm, {
  type CategoryEditInitial,
  type ParentOption,
} from './category-edit-form'

export const dynamic = 'force-dynamic'

function hasParentIdColumn(error: { code?: string } | null): boolean {
  if (!error) return true
  return error.code !== '42703'
}

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const supabase = await createClient()

  const parentProbe = await supabase.from('categories').select('parent_id').limit(1)
  const hierarchyEnabled = hasParentIdColumn(parentProbe.error)

  const lookupRows = await fetchCategoryLookupRows(supabase)

  const { data: row, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, product_categories(product_id)')
    .eq('id', id)
    .maybeSingle()

  if (error || !row) {
    notFound()
  }

  const fromLookup = lookupRows.find((r) => r.id === row.id)
  const parent_id = fromLookup?.parent_id ?? null

  const productCount = Array.isArray(row.product_categories) ? row.product_categories.length : 0

  const initial: CategoryEditInitial = {
    id: row.id as string,
    name: (row.name as string) || '',
    slug: (row.slug as string) || '',
    description: (row.description as string | null) ?? null,
    parent_id,
    productCount,
  }

  const parentOptions: ParentOption[] = lookupRows
    .filter((r) => !r.parent_id && r.id !== id)
    .map((r) => ({ id: r.id, name: r.name, slug: r.slug }))

  return (
    <CategoryEditForm initial={initial} parentOptions={parentOptions} hierarchyEnabled={hierarchyEnabled} />
  )
}
