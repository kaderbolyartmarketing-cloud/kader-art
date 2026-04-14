import PrintsHubClient from './prints-hub-client'
import { loadSubcategoryHubCards } from '@/lib/storefront/load-subcategory-hub'

export const dynamic = 'force-dynamic'

export default async function PrintsPage() {
  const subcategories = await loadSubcategoryHubCards('prints')

  return <PrintsHubClient subcategories={subcategories} />
}
