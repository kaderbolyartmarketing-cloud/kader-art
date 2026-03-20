import { createClient } from '../../../../../lib/supabase/server'
import { requireAdmin } from '../../../../../lib/auth/admin'
import NewProductForm from '@/app/admin/(dashboard)/products/new/product-form'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  await requireAdmin()
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, slug')
    .order('name', { ascending: true })

  return (
    <NewProductForm categories={categories || []} />
  )
}

