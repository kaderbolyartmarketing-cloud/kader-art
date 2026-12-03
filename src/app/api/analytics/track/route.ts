import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase/server'
import { createServiceClient } from '../../../../lib/supabase/service'
import {
  sendFacebookCapiEvent,
  mapAnalyticsEventTypeToFacebookEventName,
} from '../../../../lib/facebook-capi/client'
import { buildFacebookEventId } from '../../../../lib/tracking/facebook-event-id'
import {
  buildFacebookContents,
  parseCommerceLines,
} from '../../../../lib/tracking/facebook-content'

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
      event_id: clientFacebookEventId,
      // Meta browser identifiers: used for CAPI matching only, never persisted with the event.
      fbp: clientFbp,
      fbc: clientFbc,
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

    const fbEventName = mapAnalyticsEventTypeToFacebookEventName(event_type)
    if (fbEventName) {
      const capiEventId =
        typeof clientFacebookEventId === 'string' && clientFacebookEventId.trim()
          ? clientFacebookEventId.trim()
          : buildFacebookEventId(fbEventName)

      // Awaited (bounded by the CAPI client's timeout) so serverless runtimes do not freeze the
      // function before the Graph request completes. The browser sends this fire-and-forget.
      await (async () => {
        try {
          const service = createServiceClient()
          const { data: fbSettings } = await service
            .from('site_settings')
            .select('setting_key, setting_value')
            .in('setting_key', [
              'facebook_pixel_id',
              'facebook_capi_access_token',
              'facebook_capi_test_event_code',
            ])

          const pixelId = fbSettings?.find((r) => r.setting_key === 'facebook_pixel_id')
            ?.setting_value
          const accessToken = fbSettings?.find(
            (r) => r.setting_key === 'facebook_capi_access_token'
          )?.setting_value
          const testCode = fbSettings?.find(
            (r) => r.setting_key === 'facebook_capi_test_event_code'
          )?.setting_value

          if (!pixelId?.trim() || !accessToken?.trim()) return

          const host =
            request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
          const proto = request.headers.get('x-forwarded-proto') || 'https'
          const pathOnly =
            typeof page_path === 'string' ? page_path.split('?')[0] : '/'
          const eventSourceUrl = host ? `${proto}://${host}${pathOnly}` : undefined

          const clientIp =
            ipAddress && ipAddress !== 'unknown'
              ? ipAddress.split(',')[0].trim()
              : undefined

          // Catalog-aligned ids: `content_id` is the feed variant id (or item_group_id on product pages).
          const bodyContentId =
            typeof body.content_id === 'string' && body.content_id.trim()
              ? body.content_id.trim()
              : null
          const contentId = bodyContentId || (product_id ? String(product_id) : null)
          const contentType =
            body.content_type === 'product_group' ? 'product_group' : 'product'

          let customData: Record<string, unknown> | undefined
          if (event_type === 'product_view') {
            customData = {
              currency: 'USD',
              ...(contentId ? { content_ids: [contentId], content_type: contentType } : {}),
              ...(product_name ? { content_name: String(product_name) } : {}),
              ...(product_price != null && product_price !== ''
                ? { value: Number(product_price) }
                : {}),
            }
          } else if (event_type === 'add_to_cart') {
            const qty = Math.max(1, Math.round(Number(product_quantity ?? 1)) || 1)
            customData = {
              currency: 'USD',
              ...(cart_value != null && cart_value !== ''
                ? { value: Number(cart_value) }
                : {}),
              ...(contentId
                ? {
                    content_ids: [contentId],
                    content_type: 'product',
                    contents: [
                      {
                        id: contentId,
                        quantity: qty,
                        item_price: Number(product_price ?? 0) || 0,
                      },
                    ],
                  }
                : {}),
              ...(product_name ? { content_name: String(product_name) } : {}),
            }
          } else if (event_type === 'checkout') {
            const lines = parseCommerceLines(cart_items)
            const built = buildFacebookContents(lines)
            customData = {
              currency: 'USD',
              ...(cart_value != null && cart_value !== ''
                ? { value: Number(cart_value) }
                : {}),
              num_items: built?.num_items ?? lines.length,
              ...(built
                ? {
                    content_ids: built.content_ids,
                    contents: built.contents,
                    content_type: built.content_type,
                  }
                : {}),
            }
          } else if (event_type === 'purchase') {
            const built = buildFacebookContents(parseCommerceLines(cart_items))
            customData = {
              currency: order_currency || 'USD',
              ...(order_value != null && order_value !== ''
                ? { value: Number(order_value) }
                : {}),
              ...(built
                ? {
                    content_ids: built.content_ids,
                    contents: built.contents,
                    content_type: built.content_type,
                    num_items: built.num_items,
                  }
                : order_id
                  ? { content_ids: [String(order_id)] }
                  : {}),
            }
          }

          const emailForHash =
            typeof body.checkout_email === 'string' && body.checkout_email.trim()
              ? body.checkout_email.trim()
              : undefined

          const result = await sendFacebookCapiEvent(
            {
              pixelId: pixelId.trim(),
              accessToken: accessToken.trim(),
              testEventCode: testCode?.trim() || undefined,
            },
            {
              eventName: fbEventName,
              eventId: capiEventId,
              eventSourceUrl,
              actionSource: 'website',
              userData: {
                email: emailForHash || null,
                clientIpAddress: clientIp || null,
                clientUserAgent: typeof user_agent === 'string' ? user_agent : null,
                fbp: typeof clientFbp === 'string' ? clientFbp : null,
                fbc: typeof clientFbc === 'string' ? clientFbc : null,
              },
              ...(customData ? { customData } : {}),
            }
          )

          if (!result.success) {
            console.error('[Facebook CAPI] Relay failed:', result.error)
          }
        } catch (capiErr) {
          console.error('[Facebook CAPI] Relay error:', capiErr)
        }
      })()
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

      const cartValueNum = cart_value ? parseFloat(cart_value.toString()) : 0;

      const { data: abandonedRow, error: abandonedError } = await supabase
        .from('abandoned_checkouts')
        .insert({
          email: checkoutEmail,
          customer_name: checkoutName,
          cart_items: cartItemsJson,
          cart_value: cartValueNum,
          delivery_details: checkoutDelivery,
          visitor_id: visitor.id,
          session_id: session.id,
          abandoned_at: abandonedAt.toISOString(),
          consent_marketing: hasMarketingConsent,
        })
        .select('id')
        .single();

      if (abandonedError) {
        // Log but don't fail the request - abandoned checkout is secondary to event tracking
        console.error('Error inserting abandoned checkout:', abandonedError);
      } else if (abandonedRow?.id) {
        // Fire-and-forget: push cart to Mailchimp for abandoned cart automations
        void (async () => {
          try {
            const { pushAbandonedCartToMailchimp } = await import(
              '../../../../lib/mailchimp/abandoned-cart'
            );
            const { resolveAudienceId } = await import(
              '../../../../lib/mailchimp/resolve-audience'
            );
            const { audienceId } = await resolveAudienceId(supabase);
            const result = await pushAbandonedCartToMailchimp(
              {
                id: abandonedRow.id,
                email: checkoutEmail,
                cart_items: cartItemsJson,
                cart_value: cartValueNum,
                consent_marketing: hasMarketingConsent,
                customer_name: checkoutName,
              },
              { audienceId }
            );
            if (result.cartId) {
              await supabase
                .from('abandoned_checkouts')
                .update({ mailchimp_cart_id: result.cartId })
                .eq('id', abandonedRow.id);
            } else if (result.error) {
              console.error('[Mailchimp] abandoned cart push:', result.error);
            }
          } catch (err) {
            console.error('[Mailchimp] abandoned cart push failed:', err);
          }
        })();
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

