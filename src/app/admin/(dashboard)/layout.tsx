import { getAdminSession } from '@/lib/auth/admin-session'
import AdminDashboardLayout from './admin-dashboard-layout'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getAdminSession()

  return <AdminDashboardLayout session={session}>{children}</AdminDashboardLayout>
}
