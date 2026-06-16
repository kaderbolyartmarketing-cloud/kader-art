import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    const normalized = String(email || '').trim().toLowerCase()
    if (!normalized) {
      return NextResponse.json({ allowed: false, error: 'Email is required' }, { status: 400 })
    }

    // Pre-login check: user has no session yet, so RLS would block anon reads on admin_users.
    const supabase = createServiceClient()
    const { data, error } = await supabase
      .from('admin_users')
      .select('id')
      .eq('email', normalized)
      .maybeSingle()

    if (error) {
      return NextResponse.json({ allowed: false, error: 'Could not verify admin access' }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json(
        {
          allowed: false,
          error: 'This email is not authorized for admin access. Contact a super admin.',
        },
        { status: 403 }
      )
    }

    return NextResponse.json({ allowed: true })
  } catch {
    return NextResponse.json({ allowed: false, error: 'Invalid request' }, { status: 400 })
  }
}
