import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { getDateRange } from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get abandoned cart analytics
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
    
    // Query abandoned checkouts
    const { data: abandonedCheckouts, error: abandonedError } = await supabase
      .from('abandoned_checkouts')
      .select('*')
      .gte('abandoned_at', dateRange.startDate.toISOString())
      .lte('abandoned_at', dateRange.endDate.toISOString())
      .order('abandoned_at', { ascending: true });
    
    if (abandonedError) {
      console.error('Error fetching abandoned checkouts:', abandonedError);
      return NextResponse.json(
        { error: 'Failed to fetch abandoned checkouts' },
        { status: 500 }
      );
    }
    
    // Query checkout events to get total carts
    const { data: checkoutEvents, error: checkoutError } = await supabase
      .from('analytics_events')
      .select('session_id, created_at')
      .eq('event_type', 'checkout')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (checkoutError) {
      console.error('Error fetching checkout events:', checkoutError);
    }
    
    // Calculate funnel stages
    const totalCarts = (checkoutEvents || []).length + (abandonedCheckouts || []).length;
    const totalAbandoned = (abandonedCheckouts || []).length;
    const recoverable = (abandonedCheckouts || []).filter(ac => 
      !ac.recovered_at && ac.consent_marketing
    ).length;
    const emailed = (abandonedCheckouts || []).filter(ac => 
      ac.emailed_at !== null
    ).length;
    const recovered = (abandonedCheckouts || []).filter(ac => 
      ac.recovered_at !== null
    ).length;
    
    const funnel = {
      carts: {
        label: 'Carts',
        value: totalCarts,
        percentage: 100
      },
      abandoned: {
        label: 'Abandoned',
        value: totalAbandoned,
        percentage: totalCarts > 0 ? (totalAbandoned / totalCarts) * 100 : 0
      },
      recoverable: {
        label: 'Recoverable',
        value: recoverable,
        percentage: totalAbandoned > 0 ? (recoverable / totalAbandoned) * 100 : 0
      },
      emailed: {
        label: 'Emailed',
        value: emailed,
        percentage: recoverable > 0 ? (emailed / recoverable) * 100 : 0
      },
      recovered: {
        label: 'Recovered',
        value: recovered,
        percentage: emailed > 0 ? (recovered / emailed) * 100 : 0
      }
    };
    
    // Build time series for abandonment trends
    const cartsByDate = new Map<string, number>();
    const abandonedByDate = new Map<string, number>();
    const recoverableByDate = new Map<string, number>();
    const emailedByDate = new Map<string, number>();
    const recoveredByDate = new Map<string, number>();
    
    // Initialize all dates
    const current = new Date(dateRange.startDate);
    while (current <= dateRange.endDate) {
      const dateStr = current.toISOString().split('T')[0];
      cartsByDate.set(dateStr, 0);
      abandonedByDate.set(dateStr, 0);
      recoverableByDate.set(dateStr, 0);
      emailedByDate.set(dateStr, 0);
      recoveredByDate.set(dateStr, 0);
      current.setDate(current.getDate() + 1);
    }
    
    // Count carts by date
    (checkoutEvents || []).forEach(event => {
      const dateStr = event.created_at.split('T')[0];
      cartsByDate.set(dateStr, (cartsByDate.get(dateStr) || 0) + 1);
    });
    
    // Count abandoned checkouts by date
    (abandonedCheckouts || []).forEach(ac => {
      const dateStr = ac.abandoned_at.split('T')[0];
      abandonedByDate.set(dateStr, (abandonedByDate.get(dateStr) || 0) + 1);
      
      if (!ac.recovered_at && ac.consent_marketing) {
        recoverableByDate.set(dateStr, (recoverableByDate.get(dateStr) || 0) + 1);
      }
      
      if (ac.emailed_at) {
        const emailedDateStr = ac.emailed_at.split('T')[0];
        emailedByDate.set(emailedDateStr, (emailedByDate.get(emailedDateStr) || 0) + 1);
      }
      
      if (ac.recovered_at) {
        const recoveredDateStr = ac.recovered_at.split('T')[0];
        recoveredByDate.set(recoveredDateStr, (recoveredByDate.get(recoveredDateStr) || 0) + 1);
      }
    });
    
    // Build time series
    const timeSeries = Array.from(cartsByDate.keys()).map(date => ({
      date,
      carts: cartsByDate.get(date) || 0,
      abandoned: abandonedByDate.get(date) || 0,
      recoverable: recoverableByDate.get(date) || 0,
      emailed: emailedByDate.get(date) || 0,
      recovered: recoveredByDate.get(date) || 0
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
    console.error('Admin abandoned cart analytics error:', error);
    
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
