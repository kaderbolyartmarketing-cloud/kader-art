import { createClient } from '../supabase/server'
import { AdminUser } from '../types/database'

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  console.log('🔍 Debug - User from auth:', user?.email)
  
  if (!user?.email) {
    console.log('❌ No user email found')
    return null
  }

  const { data: adminUser, error } = await supabase
    .from('admin_users')
    .select('*')
    .eq('email', user.email)
    .single()

  console.log('🔍 Debug - Admin user query result:', { adminUser, error })
  console.log('🔍 Debug - Looking for email:', user.email)

  return adminUser
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getCurrentAdmin()
  
  if (!admin) {
    throw new Error('Admin access required')
  }
  
  return admin
}

export async function isAdmin(): Promise<boolean> {
  const admin = await getCurrentAdmin()
  return !!admin
}
