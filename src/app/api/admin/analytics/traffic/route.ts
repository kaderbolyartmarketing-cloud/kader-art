import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { getDateRange, getPreviousPeriodRange, calculateMoMChange } from '../../../../../lib/analytics/queries';

/**
 * Admin API: Get traffic analytics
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
    
    const currentRange = getDateRange(period);
    const previousRange = getPreviousPeriodRange(currentRange);
    
    // Query aggregates for current period
    const { data: currentAggregates, error: currentError } = await supabase
      .from('analytics_aggregates')
      .select('*')
      .gte('date', currentRange.startDate.toISOString().split('T')[0])
      .lte('date', currentRange.endDate.toISOString().split('T')[0])
      .is('hour', null) // Daily aggregates only
      .order('date', { ascending: true });
    
    if (currentError) {
      console.error('Error fetching current aggregates:', currentError);
      return NextResponse.json(
        { error: 'Failed to fetch analytics data' },
        { status: 500 }
      );
    }
    
    // Query aggregates for previous period (for MoM comparison)
    const { data: previousAggregates, error: previousError } = await supabase
      .from('analytics_aggregates')
      .select('*')
      .gte('date', previousRange.startDate.toISOString().split('T')[0])
      .lte('date', previousRange.endDate.toISOString().split('T')[0])
      .is('hour', null)
      .order('date', { ascending: true });
    
    if (previousError) {
      console.error('Error fetching previous aggregates:', previousError);
    }
    
    // Calculate totals for current period
    const currentTotals = {
      visits: currentAggregates?.reduce((sum, a) => sum + (a.visits || 0), 0) || 0,
      unique_visitors: currentAggregates?.reduce((sum, a) => sum + (a.unique_visitors || 0), 0) || 0,
      pageviews: currentAggregates?.reduce((sum, a) => sum + (a.pageviews || 0), 0) || 0,
      sessions: currentAggregates?.reduce((sum, a) => sum + (a.sessions || 0), 0) || 0,
      bounces: currentAggregates?.reduce((sum, a) => sum + (a.bounces || 0), 0) || 0,
    };
    
    // Calculate totals for previous period
    const previousTotals = {
      visits: previousAggregates?.reduce((sum, a) => sum + (a.visits || 0), 0) || 0,
      unique_visitors: previousAggregates?.reduce((sum, a) => sum + (a.unique_visitors || 0), 0) || 0,
      pageviews: previousAggregates?.reduce((sum, a) => sum + (a.pageviews || 0), 0) || 0,
      sessions: previousAggregates?.reduce((sum, a) => sum + (a.sessions || 0), 0) || 0,
      bounces: previousAggregates?.reduce((sum, a) => sum + (a.bounces || 0), 0) || 0,
    };
    
    // Calculate bounce rate
    const bounceRate = currentTotals.sessions > 0 
      ? (currentTotals.bounces / currentTotals.sessions) * 100 
      : 0;
    const previousBounceRate = previousTotals.sessions > 0
      ? (previousTotals.bounces / previousTotals.sessions) * 100
      : 0;
    
    // Calculate MoM changes
    const visitsChange = calculateMoMChange(currentTotals.visits, previousTotals.visits);
    const uniqueVisitorsChange = calculateMoMChange(currentTotals.unique_visitors, previousTotals.unique_visitors);
    const pageviewsChange = calculateMoMChange(currentTotals.pageviews, previousTotals.pageviews);
    const bounceRateChange = calculateMoMChange(bounceRate, previousBounceRate);
    
    // Time series data for visits chart
    const timeSeries = (currentAggregates || []).map(agg => ({
      date: agg.date,
      visits: agg.visits || 0,
      unique_visitors: agg.unique_visitors || 0,
      pageviews: agg.pageviews || 0,
    }));
    
    // Query sessions for detailed breakdowns
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('referrer_domain, device_type, browser, os, country_code')
      .gte('started_at', currentRange.startDate.toISOString())
      .lte('started_at', currentRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
    }
    
    // Calculate top sources
    const sourceCounts = new Map<string, number>();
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
      
      sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
    });
    
    const topSources = Array.from(sourceCounts.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
    
    // Calculate top devices
    const deviceCounts = new Map<string, number>();
    (sessions || []).forEach(session => {
      const device = session.device_type || 'Unknown';
      deviceCounts.set(device, (deviceCounts.get(device) || 0) + 1);
    });
    
    const topDevices = Array.from(deviceCounts.entries())
      .map(([device, count]) => ({ device, count }))
      .sort((a, b) => b.count - a.count);
    
    // Calculate top browsers
    const browserCounts = new Map<string, number>();
    (sessions || []).forEach(session => {
      const browser = session.browser || 'Unknown';
      browserCounts.set(browser, (browserCounts.get(browser) || 0) + 1);
    });
    
    const topBrowsers = Array.from(browserCounts.entries())
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    // Calculate top OS
    const osCounts = new Map<string, number>();
    (sessions || []).forEach(session => {
      const os = session.os || 'Unknown';
      osCounts.set(os, (osCounts.get(os) || 0) + 1);
    });
    
    const topOS = Array.from(osCounts.entries())
      .map(([os, count]) => ({ os, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    // Calculate geography
    const countryCounts = new Map<string, number>();
    (sessions || []).forEach(session => {
      const country = session.country_code || 'Unknown';
      countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
    });
    
    const topCountries = Array.from(countryCounts.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    return NextResponse.json({
      stats: {
        visits: {
          value: currentTotals.visits,
          change: visitsChange
        },
        bounce_rate: {
          value: bounceRate,
          change: bounceRateChange
        },
        unique_visitors: {
          value: currentTotals.unique_visitors,
          change: uniqueVisitorsChange
        },
        pageviews: {
          value: currentTotals.pageviews,
          change: pageviewsChange
        }
      },
      timeSeries,
      topSources,
      topDevices,
      topBrowsers,
      topOS,
      topCountries,
      dateRange: {
        start: currentRange.startDate.toISOString(),
        end: currentRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin traffic analytics error:', error);
    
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
