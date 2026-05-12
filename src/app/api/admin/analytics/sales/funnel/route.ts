import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import {
  resolveAnalyticsDateRange,
  buildVisitsSeriesForChart,
  localDateKey,
} from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get purchase funnel analytics
 * 
 * Query parameters:
 * - period: preset or "Custom"
 * - start, end: optional YYYY-MM-DD; when both valid, overrides period
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const period = searchParams.get('period') || 'Last 30 Days';
    const granularityParam = searchParams.get('granularity') || 'daily';
    const granularity: 'daily' | 'weekly' | 'monthly' =
      granularityParam === 'weekly' || granularityParam === 'monthly'
        ? granularityParam
        : 'daily';

    const dateRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );

    const { data: paidOrdersInRange, error: paidOrdersError } = await supabase
      .from('orders')
      .select('paid_at')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
      .gte('paid_at', dateRange.startDate.toISOString())
      .lte('paid_at', dateRange.endDate.toISOString());

    if (paidOrdersError) {
      console.error('Error fetching paid orders for funnel:', paidOrdersError);
    }

    const paidOrderCount = (paidOrdersInRange || []).length;
    
    // Query all relevant events
    const { data: events, error: eventsError } = await supabase
      .from('analytics_events')
      .select('event_type, created_at')
      .in('event_type', ['pageview', 'product_view', 'add_to_cart', 'checkout', 'purchase'])
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString())
      .order('created_at', { ascending: true });
    
    if (eventsError) {
      console.error('Error fetching events:', eventsError);
      return NextResponse.json(
        { error: 'Failed to fetch events' },
        { status: 500 }
      );
    }
    
    // Count events by type
    const eventCounts = {
      visits: 0,
      product_view: 0,
      add_to_cart: 0,
      checkout: 0,
    };
    
    // Get unique sessions for visits
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, started_at')
      .gte('started_at', dateRange.startDate.toISOString())
      .lte('started_at', dateRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
    } else {
      eventCounts.visits = (sessions || []).length;
    }
    
    (events || []).forEach(event => {
      switch (event.event_type) {
        case 'product_view':
          eventCounts.product_view++;
          break;
        case 'add_to_cart':
          eventCounts.add_to_cart++;
          break;
        case 'checkout':
          eventCounts.checkout++;
          break;
      }
    });
    
    // Calculate funnel stages
    const funnel = {
      visits: {
        label: 'Visits',
        value: eventCounts.visits,
        percentage: 100
      },
      viewed_product: {
        label: 'Viewed Product',
        value: eventCounts.product_view,
        percentage: eventCounts.visits > 0 
          ? (eventCounts.product_view / eventCounts.visits) * 100 
          : 0
      },
      added_to_cart: {
        label: 'Added to Cart',
        value: eventCounts.add_to_cart,
        percentage: eventCounts.product_view > 0
          ? (eventCounts.add_to_cart / eventCounts.product_view) * 100
          : 0
      },
      purchased: {
        label: 'Purchased',
        value: paidOrderCount,
        percentage:
          eventCounts.checkout > 0 ? (paidOrderCount / eventCounts.checkout) * 100 : 0,
      },
    };
    
    const visitsByDate = new Map<string, number>();
    ;(sessions || []).forEach((session) => {
      const dateStr = localDateKey(new Date(session.started_at));
      visitsByDate.set(dateStr, (visitsByDate.get(dateStr) || 0) + 1);
    });

    const productViewByDate = new Map<string, number>();
    const addToCartByDate = new Map<string, number>();
    const checkoutByDate = new Map<string, number>();
    (events || []).forEach((event) => {
      const dateStr = localDateKey(new Date(event.created_at));
      switch (event.event_type) {
        case 'product_view':
          productViewByDate.set(dateStr, (productViewByDate.get(dateStr) || 0) + 1);
          break;
        case 'add_to_cart':
          addToCartByDate.set(dateStr, (addToCartByDate.get(dateStr) || 0) + 1);
          break;
        case 'checkout':
          checkoutByDate.set(dateStr, (checkoutByDate.get(dateStr) || 0) + 1);
          break;
      }
    });

    const purchaseByDate = new Map<string, number>();
    (paidOrdersInRange || []).forEach((row) => {
      if (!row.paid_at) return;
      const dateStr = localDateKey(new Date(row.paid_at));
      purchaseByDate.set(dateStr, (purchaseByDate.get(dateStr) || 0) + 1);
    });

    const visitsSeries = buildVisitsSeriesForChart(
      visitsByDate,
      dateRange.startDate,
      dateRange.endDate,
      granularity
    );
    const productViewSeries = buildVisitsSeriesForChart(
      productViewByDate,
      dateRange.startDate,
      dateRange.endDate,
      granularity
    );
    const addToCartSeries = buildVisitsSeriesForChart(
      addToCartByDate,
      dateRange.startDate,
      dateRange.endDate,
      granularity
    );
    const checkoutSeries = buildVisitsSeriesForChart(
      checkoutByDate,
      dateRange.startDate,
      dateRange.endDate,
      granularity
    );
    const purchaseSeries = buildVisitsSeriesForChart(
      purchaseByDate,
      dateRange.startDate,
      dateRange.endDate,
      granularity
    );

    const timeSeries = visitsSeries.map((row, i) => ({
      date: row.date,
      visits: row.visits,
      product_view: productViewSeries[i]?.visits || 0,
      add_to_cart: addToCartSeries[i]?.visits || 0,
      checkout: checkoutSeries[i]?.visits || 0,
      purchase: purchaseSeries[i]?.visits || 0,
    }));
    
    return NextResponse.json({
      funnel,
      timeSeries,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin purchase funnel analytics error:', error);
    
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
