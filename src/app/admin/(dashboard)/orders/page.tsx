import { redirect } from 'next/navigation'
import { getCurrentAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'
import OrdersClient, { type AdminOrderRow } from './orders-client'

export const dynamic = 'force-dynamic'

export default async function AdminOrdersPage() {
  const admin = await getCurrentAdmin()
  if (!admin) {
    redirect('/admin/login')
  }

  const supabase = await createClient()
  const { data: orders, error } = await supabase
    .from('orders')
    .select(
      'id, square_order_id, customer_name, customer_email, customer_phone, delivery_details, cart_items, total_amount, currency, fulfillment_status, status, paid_at, created_at'
    )
    .eq('status', 'paid')
    .order('created_at', { ascending: false })
    .limit(300)

  if (error) {
    console.error('Admin orders page query:', error)
  }

  return <OrdersClient initialOrders={(orders ?? []) as AdminOrderRow[]} />
}
