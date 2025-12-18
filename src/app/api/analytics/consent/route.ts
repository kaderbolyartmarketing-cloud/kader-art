import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase/server'

/**
 * Analytics Consent API
 * Manages user consent preferences
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()

    const { consent_given, visitor_id } = body

    if (typeof consent_given !== 'boolean' || !visitor_id) {
      return NextResponse.json(
        { error: 'Invalid request' },
        { status: 400 }
      )
    }

    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown'

    // Upsert consent record
    const { error } = await supabase
      .from('analytics_consent')
      .upsert({
        visitor_id,
        consent_given,
        consent_type: 'analytics',
        consent_date: new Date().toISOString(),
        user_agent: request.headers.get('user-agent') || null,
        ip_address: ipAddress !== 'unknown' ? ipAddress : null,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'visitor_id,consent_type',
      })

    if (error) {
      console.error('Error updating consent:', error)
      return NextResponse.json(
        { error: 'Failed to update consent' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Consent update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const visitorId = request.nextUrl.searchParams.get('visitor_id')

    if (!visitorId) {
      return NextResponse.json(
        { error: 'Missing visitor_id' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('analytics_consent')
      .select('consent_given, consent_date')
      .eq('visitor_id', visitorId)
      .eq('consent_type', 'analytics')
      .single()

    if (error && error.code === 'PGRST116') {
      // No consent record found
      return NextResponse.json({ consent_given: false })
    }

    if (error) {
      console.error('Error fetching consent:', error)
      return NextResponse.json(
        { error: 'Failed to fetch consent' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      consent_given: data?.consent_given || false,
      consent_date: data?.consent_date || null,
    })
  } catch (error) {
    console.error('Consent fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

