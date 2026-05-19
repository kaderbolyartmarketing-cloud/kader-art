import { createClient } from '../../../../../lib/supabase/server'
import { requireAdmin } from '../../../../../lib/auth/admin'
import { normalizeCategoryOptions } from '@/lib/admin/product-category-options'
import { fetchCategoryLookupRows } from '../../../../../lib/supabase/category-lookup'
import ProductForm from '@/app/admin/(dashboard)/products/new/product-form'
import { fetchPrintSizeCatalog } from '@/lib/supabase/print-size-catalog'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  await requireAdmin()
  const supabase = await createClient()

  const lookupRows = await fetchCategoryLookupRows(supabase)
  const printSizes = await fetchPrintSizeCatalog(supabase)

  return (
    <ProductForm
      categories={normalizeCategoryOptions(lookupRows)}
      initialPrintSizes={printSizes}
    />
  )
}

