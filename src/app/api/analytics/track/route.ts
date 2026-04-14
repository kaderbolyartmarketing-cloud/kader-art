import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase/server'

/**
 * Analytics Tracking API
 * Receives events from the tracking pixel
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()

    // Validate required fields
    if (!body.event_type || !body.visitor_id || !body.session_id) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const rawPath = typeof body.page_path === 'string' ? body.page_path : ''
    const normalizedPath = rawPath.split('?')[0]
    const isAdminPath =
      normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')
    if (isAdminPath) {
      // Explicitly ignore internal admin page tracking at the ingestion boundary.
      return NextResponse.json({ success: true, ignored: 'admin_path' })
    }

    // Extract data from request
    const {
      event_type,
      visitor_id,
      session_id,
      page_path,
      page_title,
      page_referrer,
      referrer_domain,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_term,
      utm_content,
      device_type,
      browser,
      browser_version,
      os,
      os_version,
      screen_width,
      screen_height,
      user_agent,
      // E-commerce fields
      product_id,
      product_name,
      product_category,
      product_price,
      product_quantity,
      cart_value,
      cart_items,
      order_id,
      order_value,
      order_currency,
      // Custom event properties
      ...event_properties
    } = body

    // Get client IP (for geographic tracking)
    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown'

    // Step 1: Get or create visitor
    const { data: visitorData, error: visitorError } = await supabase
      .from('analytics_visitors')
      .select('id')
      .eq('visitor_id', visitor_id)
      .single()

    let visitor = visitorData

    if (visitorError && visitorError.code === 'PGRST116') {
      // Visitor doesn't exist, create it
      const { data: newVisitor, error: createError } = await supabase
        .from('analytics_visitors')
        .insert({
          visitor_id,
          device_type,
          browser,
          browser_version,
          os,
          os_version,
          screen_width,
          screen_height,
          referrer: page_referrer,
          referrer_domain,
        })
        .select('id')
        .single()

      if (createError) {
        console.error('Error creating visitor:', createError)
        return NextResponse.json(
          { error: 'Failed to create visitor' },
          { status: 500 }
        )
      }
      visitor = newVisitor
    } else if (visitorError) {
      console.error('Error fetching visitor:', visitorError)
      return NextResponse.json(
        { error: 'Failed to fetch visitor' },
        { status: 500 }
      )
    } else if (visitor) {
      // Update visitor's last seen
      await supabase
        .from('analytics_visitors')
        .update({
          last_seen_at: new Date().toISOString(),
          device_type,
          browser,
          browser_version,
          os,
          os_version,
          referrer_domain,
        })
        .eq('id', visitor.id)
    }

    if (!visitor) {
      return NextResponse.json(
        { error: 'Failed to establish visitor' },
        { status: 500 }
      )
    }

    // Step 2: Get or create session
    const { data: sessionData, error: sessionError } = await supabase
      .from('analytics_sessions')
      .select('id, pageviews')
      .eq('session_id', session_id)
      .single()

    let session = sessionData

    if (sessionError && sessionError.code === 'PGRST116') {
      // Session doesn't exist, create it
      const { data: newSession, error: createError } = await supabase
        .from('analytics_sessions')
        .insert({
          session_id,
          visitor_id: visitor.id,
          entry_page: page_path,
          referrer: page_referrer,
          referrer_domain,
          utm_source,
          utm_medium,
          utm_campaign,
          utm_term,
          utm_content,
          device_type,
          browser,
          os,
        })
        .select('id, pageviews')
        .single()

      if (createError) {
        console.error('Error creating session:', createError)
        return NextResponse.json(
          { error: 'Failed to create session' },
          { status: 500 }
        )
      }
      session = newSession
    } else if (sessionError) {
      console.error('Error fetching session:', sessionError)
      return NextResponse.json(
        { error: 'Failed to fetch session' },
        { status: 500 }
      )
    } else if (session) {
      // Update session pageviews
      await supabase
        .from('analytics_sessions')
        .update({
          pageviews: (session.pageviews || 0) + 1,
          exit_page: page_path,
          is_bounce: false, // If we're tracking, it's not a bounce
        })
        .eq('id', session.id)
    }

    if (!session) {
      return NextResponse.json(
        { error: 'Failed to establish session' },
        { status: 500 }
      )
    }

    // Step 3: Create event
    const { error: eventError } = await supabase
      .from('analytics_events')
      .insert({
        event_type,
        session_id: session.id,
        visitor_id: visitor.id,
        page_path,
        page_title,
        page_referrer,
        product_id,
        product_name,
        product_category,
        product_price: product_price ? parseFloat(product_price) : null,
        product_quantity: product_quantity ? parseInt(product_quantity) : null,
        cart_value: cart_value ? parseFloat(cart_value) : null,
        cart_items: cart_items ? JSON.stringify(cart_items) : null,
        order_id,
        order_value: order_value ? parseFloat(order_value) : null,
        order_currency: order_currency || 'USD',
        event_properties: Object.keys(event_properties).length > 0 
          ? JSON.stringify(event_properties) 
          : null,
        user_agent,
        ip_address: ipAddress !== 'unknown' ? ipAddress : null,
        device_type,
      })

    if (eventError) {
      console.error('Error creating event:', eventError)
      return NextResponse.json(
        { error: 'Failed to create event' },
        { status: 500 }
      )
    }

    // Step 4: If cart_abandonment event with checkout_email, insert into abandoned_checkouts
    if (event_type === 'cart_abandonment' && event_properties.checkout_email) {
      const checkoutEmail = event_properties.checkout_email as string;
      const checkoutName =
        typeof event_properties.checkout_name === 'string'
          ? event_properties.checkout_name
          : null;
      const checkoutDelivery =
        event_properties.checkout_delivery &&
        typeof event_properties.checkout_delivery === 'object'
          ? event_properties.checkout_delivery
          : null;
      
      // Check marketing consent from analytics_consent table
      // Note: analytics_consent uses visitor_id (text cookie), not UUID
      let hasMarketingConsent = false;
      if (visitor_id) {
        const { data: consentData } = await supabase
          .from('analytics_consent')
          .select('consent_given')
          .eq('visitor_id', visitor_id)
          .eq('consent_type', 'marketing')
          .single();
        
        hasMarketingConsent = consentData?.consent_given === true;
      }

      // Insert into abandoned_checkouts
      // Note: We don't use ON CONFLICT here because same email can abandon multiple times
      // The table allows multiple records per email (different abandoned_at times)
      const abandonedAt = new Date();
      
      // Parse cart_items if it's a string, otherwise use as-is
      let cartItemsJson: unknown = [];
      if (cart_items) {
        if (typeof cart_items === 'string') {
          try {
            cartItemsJson = JSON.parse(cart_items);
          } catch {
            cartItemsJson = [];
          }
        } else {
          cartItemsJson = cart_items;
        }
      }

      const { error: abandonedError } = await supabase
        .from('abandoned_checkouts')
        .insert({
          email: checkoutEmail,
          customer_name: checkoutName,
          cart_items: cartItemsJson,
          cart_value: cart_value ? parseFloat(cart_value.toString()) : 0,
          delivery_details: checkoutDelivery,
          visitor_id: visitor.id,
          session_id: session.id,
          abandoned_at: abandonedAt.toISOString(),
          consent_marketing: hasMarketingConsent,
        });

      if (abandonedError) {
        // Log but don't fail the request - abandoned checkout is secondary to event tracking
        console.error('Error inserting abandoned checkout:', abandonedError);
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Analytics tracking error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Allow CORS for tracking pixel
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}

