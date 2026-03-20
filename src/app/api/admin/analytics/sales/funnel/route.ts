import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { getDateRange } from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get purchase funnel analytics
 * 
 * Query parameters:
 * - period: "Last 7 days" | "Last 30 Days" | "Last 3 months" | "Last 6 months"
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const period = searchParams.get('period') || 'Last 30 Days';
    const granularity = searchParams.get('granularity') || 'daily';
    
    const dateRange = getDateRange(period);
    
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
      purchase: 0
    };
    
    // Get unique sessions for visits
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id')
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
        case 'purchase':
          eventCounts.purchase++;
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
        value: eventCounts.purchase,
        percentage: eventCounts.checkout > 0
          ? (eventCounts.purchase / eventCounts.checkout) * 100
          : 0
      }
    };
    
    // Build time series for funnel trends
    const eventsByDate = new Map<string, {
      visits: number;
      product_view: number;
      add_to_cart: number;
      checkout: number;
      purchase: number;
    }>();
    
    // Initialize all dates
    const current = new Date(dateRange.startDate);
    while (current <= dateRange.endDate) {
      const dateStr = current.toISOString().split('T')[0];
      eventsByDate.set(dateStr, {
        visits: 0,
        product_view: 0,
        add_to_cart: 0,
        checkout: 0,
        purchase: 0
      });
      current.setDate(current.getDate() + 1);
    }
    
    // Count events by date
    (events || []).forEach(event => {
      const dateStr = event.created_at.split('T')[0];
      const dateData = eventsByDate.get(dateStr);
      if (dateData) {
        switch (event.event_type) {
          case 'product_view':
            dateData.product_view++;
            break;
          case 'add_to_cart':
            dateData.add_to_cart++;
            break;
          case 'checkout':
            dateData.checkout++;
            break;
          case 'purchase':
            dateData.purchase++;
            break;
        }
      }
    });
    
    // Add visits to time series (simplified - use session count per day)
    const sessionsByDate = new Map<string, number>();
    (sessions || []).forEach(session => {
      // Sessions don't have created_at, so we'll use a simplified approach
      // In production, you'd track session start dates
    });
    
    // Build time series
    const timeSeries = Array.from(eventsByDate.entries()).map(([date, data]) => ({
      date,
      visits: data.visits, // Will be filled from aggregates if available
      product_view: data.product_view,
      add_to_cart: data.add_to_cart,
      checkout: data.checkout,
      purchase: data.purchase
    }));
    
    // Fill visits from aggregates if available
    const { data: aggregates, error: aggregatesError } = await supabase
      .from('analytics_aggregates')
      .select('date, visits')
      .gte('date', dateRange.startDate.toISOString().split('T')[0])
      .lte('date', dateRange.endDate.toISOString().split('T')[0])
      .is('hour', null);
    
    if (!aggregatesError && aggregates) {
      aggregates.forEach(agg => {
        const timeSeriesItem = timeSeries.find(ts => ts.date === agg.date);
        if (timeSeriesItem) {
          timeSeriesItem.visits = agg.visits || 0;
        }
      });
    }
    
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
