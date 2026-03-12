import { createClient } from '../../../../lib/supabase/server'
import CategoriesClient from './categories-client'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function CategoriesPage() {
  const supabase = await createClient()
  
  const { data: categories, error } = await supabase
    .from('categories')
    .select(`
      *,
      product_categories (
        products (
          title
        )
      )
    `)
    .order('name', { ascending: true })

  if (error) {
    console.error('Error fetching categories:', error)
  }

  return <CategoriesClient initialCategories={categories || []} />
}
