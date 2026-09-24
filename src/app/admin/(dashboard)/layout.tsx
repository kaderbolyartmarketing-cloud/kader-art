import { Source_Serif_4 } from 'next/font/google'
import { getAdminSession } from '@/lib/auth/admin-session'
import { hasAdminPageAccess } from '@/lib/auth/admin-pages'
import { createClient } from '@/lib/supabase/server'
import AdminDashboardLayout from './admin-dashboard-layout'

const adminSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-admin-serif',
  display: 'swap',
})

async function countNewOrders(): Promise<number> {
  const supabase = await createClient()
  const { count, error } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'paid')
    .or('fulfillment_status.is.null,fulfillment_status.eq.new_order')
  if (error) {
    console.error('Admin layout new-order count:', error)
    return 0
  }
  return count ?? 0
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getAdminSession()
  const newOrderCount =
    session && hasAdminPageAccess(session.pageKeys, 'orders') ? await countNewOrders() : 0

  return (
    <div className={adminSerif.variable}>
      <AdminDashboardLayout session={session} newOrderCount={newOrderCount}>
        {children}
      </AdminDashboardLayout>
    </div>
  )
}
