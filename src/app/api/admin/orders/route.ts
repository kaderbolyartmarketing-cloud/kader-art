import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * List paid orders for the admin Orders page (fulfillment pipeline).
 */
export async function GET() {
  try {
    await requireAdmin()
    const supabase = await createClient()

    const { data: rows, error } = await supabase
      .from('orders')
      .select(
        'id, square_order_id, customer_name, customer_email, cart_items, total_amount, currency, fulfillment_status, status, paid_at, created_at'
      )
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(300)

    if (error) {
      console.error('admin orders GET:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ orders: rows ?? [] })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('admin orders GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
