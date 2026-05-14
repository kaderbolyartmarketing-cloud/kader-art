import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/admin'

/**
 * GET /api/admin/orders/prodigi/:squareOrderId
 * Prodigi fulfillment snapshot for a Square order (admin only).
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ squareOrderId: string }> }
) {
  try {
    await requireAdmin()
    const { squareOrderId } = await context.params
    if (!squareOrderId?.trim()) {
      return NextResponse.json({ error: 'squareOrderId required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(
        'id, square_order_id, status, customer_email, total_amount, currency, paid_at, cart_items'
      )
      .eq('square_order_id', squareOrderId.trim())
      .maybeSingle()

    if (orderError) {
      return NextResponse.json({ error: orderError.message }, { status: 500 })
    }

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const { data: prodigi, error: pError } = await supabase
      .from('prodigi_orders')
      .select(
        'status, prodigi_order_id, outcome, stage, last_error, retry_count, request_payload, response_payload, created_at, updated_at'
      )
      .eq('square_order_id', squareOrderId.trim())
      .maybeSingle()

    if (pError) {
      return NextResponse.json({ error: pError.message }, { status: 500 })
    }

    return NextResponse.json({
      order,
      prodigi: prodigi ?? null,
    })
  } catch (e) {
    if (e instanceof Error && e.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Internal error' },
      { status: 500 }
    )
  }
}
