import { getAdminSession, sessionCanAccessPage, type AdminSession } from '@/lib/auth/admin-session'
import type { AdminPageKey } from '@/lib/auth/admin-pages'

export type { AdminSession } from '@/lib/auth/admin-session'

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  return getAdminSession()
}

/** @deprecated Use getCurrentAdminSession — returns the admin_users row only. */
export async function getCurrentAdmin() {
  const session = await getAdminSession()
  return session?.user ?? null
}

export async function requireAdmin(options?: { pageKey?: AdminPageKey }): Promise<AdminSession> {
  const session = await getAdminSession()
  if (!session) {
    throw new Error('Admin access required')
  }
  if (options?.pageKey && !sessionCanAccessPage(session, options.pageKey)) {
    throw new Error('You do not have permission to access this area')
  }
  return session
}

export async function requireSuperAdmin(): Promise<AdminSession> {
  const session = await requireAdmin()
  if (!session.isSuperAdmin) {
    throw new Error('Super admin access required')
  }
  return session
}

export async function isAdmin(): Promise<boolean> {
  const session = await getAdminSession()
  return !!session
}
