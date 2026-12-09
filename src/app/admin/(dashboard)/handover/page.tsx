import { redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/auth/admin-session'
import { createClient } from '@/lib/supabase/server'
import { HANDOVER_KEY_PREFIX, parseChecklistRows } from '@/lib/handover/state'
import { HandoverClient } from './handover-client'

export const metadata = {
  title: 'Handover - Admin Dashboard',
  description: 'Checklist and guides for handing the Kader Boly Art web app over to its owners.',
}

// Admin pages require authentication.
export const dynamic = 'force-dynamic'

export default async function AdminHandoverPage() {
  const session = await getAdminSession()
  // Account-ownership details are for the people running the handover only.
  if (!session?.isSuperAdmin) redirect('/admin')

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('setting_key, setting_value, updated_by')
    .like('setting_key', `${HANDOVER_KEY_PREFIX}%`)

  return (
    <HandoverClient
      initialState={parseChecklistRows(data)}
      currentUserEmail={session.user.email}
      loadError={error ? 'Saved progress could not be loaded. Ticking items may not save.' : null}
    />
  )
}
