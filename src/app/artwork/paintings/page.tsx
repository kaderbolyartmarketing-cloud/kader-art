import PaintingsHubClient from './paintings-hub-client'
import { loadSubcategoryHubCards } from '@/lib/storefront/load-subcategory-hub'

export const dynamic = 'force-dynamic'

export default async function PaintingsPage() {
  const subcategories = await loadSubcategoryHubCards('paintings')

  return <PaintingsHubClient subcategories={subcategories} />
}
