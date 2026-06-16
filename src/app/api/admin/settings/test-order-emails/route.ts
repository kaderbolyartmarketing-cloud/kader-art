import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import {
  sendCustomerOrderConfirmationEmail,
  sendSalesConfirmationEmail,
} from '@/lib/resend/email'

const bodySchema = z.object({
  template: z.enum(['customer', 'sales']),
})

/**
 * Send a sample order confirmation email to the current admin for Resend testing.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const json = await request.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const recipientEmail = admin.user.email || 'jarrod@joliveradvertising.com'
    if (!recipientEmail) {
      return NextResponse.json({ error: 'No email on account' }, { status: 400 })
    }

    const recipientName = admin.user.display_name || undefined
    const now = new Date().toISOString()
    const mockOrderId = `TEST-${Date.now().toString(36).toUpperCase()}`

    const mockItems = [
      {
        name: 'Sample Artwork (test email)',
        quantity: 1,
        price: 42.5,
        size: '24" x 36"' as const,
        material: 'Canvas' as const,
      },
    ]

    if (parsed.data.template === 'sales') {
      const result = await sendSalesConfirmationEmail(
        {
          orderId: mockOrderId,
          orderValue: 42.5,
          orderCurrency: 'USD',
          customerEmail: recipientEmail,
          customerName: recipientName || 'Test customer',
          items: mockItems,
          paymentId: `test_${mockOrderId.slice(0, 12)}`,
          paymentDate: now,
        },
        recipientEmail,
        recipientName
      )

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || 'Failed to send' },
          { status: 502 }
        )
      }
      return NextResponse.json({ success: true, template: 'sales' as const })
    }

    const result = await sendCustomerOrderConfirmationEmail({
      orderId: mockOrderId,
      orderValue: 42.5,
      orderCurrency: 'USD',
      customerEmail: recipientEmail,
      customerName: recipientName || 'there',
      items: mockItems,
      paymentDate: now,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send' },
        { status: 502 }
      )
    }
    return NextResponse.json({ success: true, template: 'customer' as const })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('test-order-emails:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
