import { requireAdmin } from '@/lib/auth/admin'
import { getFaqTreeForAdmin } from '@/lib/supabase/faq'
import FaqEditorClient from './faq-editor-client'

export const dynamic = 'force-dynamic'

export default async function AdminFaqPage() {
  await requireAdmin({ pageKey: 'content' })
  const categories = await getFaqTreeForAdmin()

  return <FaqEditorClient initialCategories={categories} />
}
