import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { getDateRange } from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get traffic sources analytics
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
    
    // Query aggregates for time series
    const { data: aggregates, error: aggregatesError } = await supabase
      .from('analytics_aggregates')
      .select('*')
      .gte('date', dateRange.startDate.toISOString().split('T')[0])
      .lte('date', dateRange.endDate.toISOString().split('T')[0])
      .is('hour', null)
      .order('date', { ascending: true });
    
    if (aggregatesError) {
      console.error('Error fetching aggregates:', aggregatesError);
      return NextResponse.json(
        { error: 'Failed to fetch analytics data' },
        { status: 500 }
      );
    }
    
    // Build time series for all sources
    const timeSeries = {
      all: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.visits || 0
      })),
      direct: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.direct_visits || 0
      })),
      social: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.social_visits || 0
      })),
      search: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.search_visits || 0
      })),
      referral: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.referral_visits || 0
      })),
      email: (aggregates || []).map(agg => ({
        date: agg.date,
        visits: agg.email_visits || 0
      }))
    };
    
    // Query sessions for source breakdown
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, referrer_domain, started_at')
      .gte('started_at', dateRange.startDate.toISOString())
      .lte('started_at', dateRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      return NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 }
      );
    }
    
    // Query purchase events for revenue calculation
    const { data: purchases, error: purchasesError } = await supabase
      .from('analytics_events')
      .select('order_value, session_id, created_at')
      .eq('event_type', 'purchase')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (purchasesError) {
      console.error('Error fetching purchases:', purchasesError);
    }
    
    // Query checkout events
    const { data: checkouts, error: checkoutsError } = await supabase
      .from('analytics_events')
      .select('session_id, created_at')
      .eq('event_type', 'checkout')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (checkoutsError) {
      console.error('Error fetching checkouts:', checkoutsError);
    }
    
    // Create session lookup map
    const sessionMap = new Map((sessions || []).map(s => [s.id, s]));
    
    // Group purchases by source
    const sourceStats = new Map<string, {
      visits: number;
      revenue: number;
      checkouts: number;
      purchases: number;
    }>();
    
    // Initialize all source types
    ['Direct', 'Social', 'Search', 'Referral', 'Email'].forEach(source => {
      sourceStats.set(source, { visits: 0, revenue: 0, checkouts: 0, purchases: 0 });
    });
    
    // Count visits by source
    (sessions || []).forEach(session => {
      const domain = session.referrer_domain || '';
      let source = 'Direct';
      
      if (!domain) {
        source = 'Direct';
      } else if (['facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com'].some(d => domain.includes(d))) {
        source = 'Social';
      } else if (['google.com', 'bing.com', 'yahoo.com'].some(d => domain.includes(d))) {
        source = 'Search';
      } else if (domain.includes('mail') || domain.includes('email')) {
        source = 'Email';
      } else {
        source = 'Referral';
      }
      
      const stats = sourceStats.get(source)!;
      stats.visits++;
      sourceStats.set(source, stats);
    });
    
    // Count checkouts and purchases by source
    (checkouts || []).forEach(checkout => {
      const session = sessionMap.get(checkout.session_id);
      if (session) {
        const domain = session.referrer_domain || '';
        let source = 'Direct';
        
        if (!domain) {
          source = 'Direct';
        } else if (['facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com'].some(d => domain.includes(d))) {
          source = 'Social';
        } else if (['google.com', 'bing.com', 'yahoo.com'].some(d => domain.includes(d))) {
          source = 'Search';
        } else if (domain.includes('mail') || domain.includes('email')) {
          source = 'Email';
        } else {
          source = 'Referral';
        }
        
        const stats = sourceStats.get(source)!;
        stats.checkouts++;
        sourceStats.set(source, stats);
      }
    });
    
    (purchases || []).forEach(purchase => {
      const session = sessionMap.get(purchase.session_id);
      if (session) {
        const domain = session.referrer_domain || '';
        let source = 'Direct';
        
        if (!domain) {
          source = 'Direct';
        } else if (['facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com'].some(d => domain.includes(d))) {
          source = 'Social';
        } else if (['google.com', 'bing.com', 'yahoo.com'].some(d => domain.includes(d))) {
          source = 'Search';
        } else if (domain.includes('mail') || domain.includes('email')) {
          source = 'Email';
        } else {
          source = 'Referral';
        }
        
        const stats = sourceStats.get(source)!;
        stats.purchases++;
        stats.revenue += parseFloat(purchase.order_value?.toString() || '0');
        sourceStats.set(source, stats);
      }
    });
    
    // Calculate totals
    const totalVisits = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.visits, 0);
    const totalRevenue = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.revenue, 0);
    const totalCheckouts = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.checkouts, 0);
    
    // Build sources table
    const sourcesTable = Array.from(sourceStats.entries()).map(([source, stats]) => {
      const conversionRate = stats.visits > 0 ? (stats.checkouts / stats.visits) * 100 : 0;
      const aov = stats.purchases > 0 ? stats.revenue / stats.purchases : 0;
      const rpv = stats.visits > 0 ? stats.revenue / stats.visits : 0;
      
      return {
        source,
        visits: stats.visits,
        visits_percentage: totalVisits > 0 ? (stats.visits / totalVisits) * 100 : 0,
        revenue: stats.revenue,
        revenue_percentage: totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0,
        checkouts: stats.checkouts,
        checkouts_percentage: totalCheckouts > 0 ? (stats.checkouts / totalCheckouts) * 100 : 0,
        conversion_rate: conversionRate,
        aov,
        rpv
      };
    }).sort((a, b) => b.visits - a.visits);
    
    // Calculate stats cards
    const stats = {
      visits: totalVisits,
      revenue: totalRevenue,
      checkouts: totalCheckouts,
      conversion_rate: totalVisits > 0 ? (totalCheckouts / totalVisits) * 100 : 0,
      aov: totalCheckouts > 0 ? totalRevenue / totalCheckouts : 0,
      rpv: totalVisits > 0 ? totalRevenue / totalVisits : 0
    };
    
    return NextResponse.json({
      stats,
      timeSeries,
      sourcesTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin traffic sources analytics error:', error);
    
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
