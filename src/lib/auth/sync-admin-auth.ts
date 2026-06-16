import { createServiceClient } from '@/lib/supabase/service'

/** Link Supabase Auth user to admin_users and refresh last_login after magic-link sign-in. */
export async function syncAdminUserOnAuth(args: {
  authUserId: string
  email: string
  displayName?: string | null
}): Promise<void> {
  const supabase = createServiceClient()
  const email = args.email.trim().toLowerCase()
  if (!email) return

  const { data: existing } = await supabase
    .from('admin_users')
    .select('id, display_name, auth_user_id')
    .eq('email', email)
    .maybeSingle()

  if (!existing) return

  const patch: Record<string, unknown> = {
    auth_user_id: args.authUserId,
    last_login: new Date().toISOString(),
  }

  if (!existing.display_name?.trim() && args.displayName?.trim()) {
    patch.display_name = args.displayName.trim()
  }

  await supabase.from('admin_users').update(patch).eq('id', existing.id)
}
