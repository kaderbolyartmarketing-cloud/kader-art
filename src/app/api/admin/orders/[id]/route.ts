import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'
import {
  formatCartItemsSummary,
  fulfillmentStatusLabel,
  isAllowedFulfillmentStatus,
  normalizeFulfillmentStatus,
  orderHasPrintItems,
} from '@/lib/orders/fulfillment-status'
import { sendOrderFulfillmentStatusUpdateEmail } from '@/lib/resend/email'

const patchBodySchema = z.object({
  fulfillment_status: z.enum(['new_order', 'print_processing', 'shipped', 'delivered']),
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const json = await request.json()
    const parsed = patchBodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid fulfillment_status' }, { status: 400 })
    }

    const supabase = await createClient()

    const { data: row, error: fetchError } = await supabase
      .from('orders')
      .select(
        'id, square_order_id, customer_name, customer_email, cart_items, total_amount, currency, fulfillment_status, status'
      )
      .eq('id', id)
      .maybeSingle()

    if (fetchError || !row) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (row.status !== 'paid') {
      return NextResponse.json(
        { error: 'Only paid orders can be updated from this screen' },
        { status: 400 }
      )
    }

    const hasPrint = orderHasPrintItems(row.cart_items)
    if (!isAllowedFulfillmentStatus(hasPrint, parsed.data.fulfillment_status)) {
      return NextResponse.json(
        {
          error: hasPrint
            ? 'Invalid status for this order.'
            : 'Print Processing applies only to orders that include print items.',
        },
        { status: 400 }
      )
    }

    const previous = normalizeFulfillmentStatus(row.fulfillment_status)
    const next = parsed.data.fulfillment_status

    if (next === previous) {
      return NextResponse.json({
        ok: true,
        unchanged: true,
        fulfillment_status: next,
        emailSent: false,
      })
    }

    const { error: updateError } = await supabase
      .from('orders')
      .update({ fulfillment_status: next })
      .eq('id', id)
      .eq('status', 'paid')

    if (updateError) {
      console.error('admin orders PATCH:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    let emailSent = false
    let emailError: string | undefined
    const email = typeof row.customer_email === 'string' ? row.customer_email.trim() : ''
    if (email && next !== previous) {
      const orderNumber = row.square_order_id || id
      const total =
        typeof row.total_amount === 'number'
          ? row.total_amount
          : Number.parseFloat(String(row.total_amount ?? 0)) || 0
      const currency = typeof row.currency === 'string' ? row.currency : 'USD'
      const result = await sendOrderFulfillmentStatusUpdateEmail({
        orderNumber,
        customerEmail: email,
        customerName: row.customer_name,
        statusLabel: fulfillmentStatusLabel(next),
        itemsSummary: formatCartItemsSummary(row.cart_items),
        orderTotal: total,
        currency,
      })
      emailSent = result.success
      if (!result.success) {
        emailError = result.error
      }
    }

    return NextResponse.json({
      ok: true,
      fulfillment_status: next,
      emailSent,
      ...(emailError ? { emailError } : {}),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('admin orders PATCH:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
