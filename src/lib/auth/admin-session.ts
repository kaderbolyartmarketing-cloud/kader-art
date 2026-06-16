import { createClient } from '@/lib/supabase/server'
import {
  ALL_ADMIN_PAGE_KEYS,
  hasAdminPageAccess,
  normalizePageKeys,
  type AdminPageKey,
} from '@/lib/auth/admin-pages'

export type AdminRoleRow = {
  id: string
  slug: string
  name: string
  description: string | null
  page_keys: string[]
  is_system: boolean
}

export type AdminUserRow = {
  id: string
  email: string
  display_name: string | null
  role: 'admin' | 'super_admin' | string
  role_id: string | null
  auth_user_id: string | null
  created_at: string
  updated_at: string | null
  last_login: string | null
  created_by: string | null
  notification_email: string | null
  receive_sales_emails: boolean
  admin_roles?: AdminRoleRow | AdminRoleRow[] | null
}

export type AdminSession = {
  user: AdminUserRow
  role: AdminRoleRow | null
  pageKeys: string[]
  isSuperAdmin: boolean
  roleName: string
}

function unwrapRole(joined: AdminUserRow['admin_roles']): AdminRoleRow | null {
  if (!joined) return null
  if (Array.isArray(joined)) return joined[0] ?? null
  return joined
}

export function resolveAdminSession(adminUser: AdminUserRow): AdminSession {
  const role = unwrapRole(adminUser.admin_roles)
  const isSuperAdmin = Boolean(
    adminUser.role === 'super_admin' ||
      role?.slug === 'super_admin' ||
      role?.page_keys?.includes('*')
  )

  const pageKeys = isSuperAdmin
    ? ['*']
    : role?.page_keys?.length
      ? normalizePageKeys(role.page_keys)
      : adminUser.role === 'super_admin'
        ? ['*']
        : [...ALL_ADMIN_PAGE_KEYS]

  return {
    user: adminUser,
    role,
    pageKeys,
    isSuperAdmin,
    roleName: role?.name ?? (adminUser.role === 'super_admin' ? 'Super Admin' : 'Admin'),
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return null

  const { data: adminUser, error } = await supabase
    .from('admin_users')
    .select(
      `
      id,
      email,
      display_name,
      role,
      role_id,
      auth_user_id,
      created_at,
      updated_at,
      last_login,
      created_by,
      notification_email,
      receive_sales_emails,
      admin_roles (
        id,
        slug,
        name,
        description,
        page_keys,
        is_system
      )
    `
    )
    .eq('email', user.email)
    .single()

  if (error || !adminUser) return null
  return resolveAdminSession(adminUser as AdminUserRow)
}

export function sessionCanAccessPage(session: AdminSession, pageKey: AdminPageKey): boolean {
  if (session.isSuperAdmin || session.pageKeys.includes('*')) return true
  return hasAdminPageAccess(session.pageKeys, pageKey)
}
