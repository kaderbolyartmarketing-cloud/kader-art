import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import {
  resolveAnalyticsDateRange,
  buildVisitsSeriesForChart,
  localDateKey,
} from '../../../../../../lib/analytics/queries';
import { classifyTrafficChannel, type TrafficChannel } from '../../../../../../lib/analytics/traffic-channel';
import { fetchAnalyticsSessionsInRange } from '../../../../../../lib/analytics/fetch-analytics-sessions';

type SessionRow = {
  id: string;
  referrer_domain: string | null;
  started_at: string;
};

const CHANNEL_SERIES_KEY: Record<TrafficChannel, 'direct' | 'social' | 'search' | 'referral' | 'email'> = {
  Direct: 'direct',
  Social: 'social',
  Search: 'search',
  Referral: 'referral',
  Email: 'email',
};

function incDay(m: Map<string, number>, day: string) {
  m.set(day, (m.get(day) || 0) + 1);
}

function sourceFromSession(session: SessionRow): TrafficChannel {
  return classifyTrafficChannel(session.referrer_domain);
}

/**
 * Admin API: Get traffic sources analytics
 *
 * Query parameters:
 * - period: preset or "Custom" (fallback when start/end missing)
 * - start, end: optional YYYY-MM-DD; when both valid, overrides period
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 *
 * Time series are built from session rows (not analytics_aggregates).
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;

    const period = searchParams.get('period') || 'Last 30 Days';
    const g = searchParams.get('granularity') || 'daily';
    const granularity = g === 'weekly' || g === 'monthly' ? g : 'daily';

    const dateRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );
    const startIso = dateRange.startDate.toISOString();
    const endIso = dateRange.endDate.toISOString();

    const sessions = await fetchAnalyticsSessionsInRange<SessionRow>(
      supabase,
      'id, referrer_domain, started_at',
      startIso,
      endIso
    );

    const dailyAll = new Map<string, number>();
    const dailyDirect = new Map<string, number>();
    const dailySocial = new Map<string, number>();
    const dailySearch = new Map<string, number>();
    const dailyReferral = new Map<string, number>();
    const dailyEmail = new Map<string, number>();

    const maps = {
      direct: dailyDirect,
      social: dailySocial,
      search: dailySearch,
      referral: dailyReferral,
      email: dailyEmail,
    };

    for (const s of sessions) {
      const day = localDateKey(new Date(s.started_at));
      incDay(dailyAll, day);
      const ch = sourceFromSession(s);
      incDay(maps[CHANNEL_SERIES_KEY[ch]], day);
    }

    const timeSeries = {
      all: buildVisitsSeriesForChart(dailyAll, dateRange.startDate, dateRange.endDate, granularity),
      direct: buildVisitsSeriesForChart(dailyDirect, dateRange.startDate, dateRange.endDate, granularity),
      social: buildVisitsSeriesForChart(dailySocial, dateRange.startDate, dateRange.endDate, granularity),
      search: buildVisitsSeriesForChart(dailySearch, dateRange.startDate, dateRange.endDate, granularity),
      referral: buildVisitsSeriesForChart(dailyReferral, dateRange.startDate, dateRange.endDate, granularity),
      email: buildVisitsSeriesForChart(dailyEmail, dateRange.startDate, dateRange.endDate, granularity),
    };

    const { data: purchases, error: purchasesError } = await supabase
      .from('analytics_events')
      .select('order_value, session_id, created_at')
      .eq('event_type', 'purchase')
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    if (purchasesError) {
      console.error('Error fetching purchases:', purchasesError);
    }

    const { data: checkouts, error: checkoutsError } = await supabase
      .from('analytics_events')
      .select('session_id, created_at')
      .eq('event_type', 'checkout')
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    if (checkoutsError) {
      console.error('Error fetching checkouts:', checkoutsError);
    }

    const sessionMap = new Map(sessions.map((s) => [s.id, s]));

    const sourceStats = new Map<
      string,
      { visits: number; revenue: number; checkouts: number; purchases: number }
    >();

    ['Direct', 'Social', 'Search', 'Referral', 'Email'].forEach((source) => {
      sourceStats.set(source, { visits: 0, revenue: 0, checkouts: 0, purchases: 0 });
    });

    for (const session of sessions) {
      const source = sourceFromSession(session);
      const stats = sourceStats.get(source)!;
      stats.visits++;
      sourceStats.set(source, stats);
    }

    for (const checkout of checkouts || []) {
      const session = sessionMap.get(checkout.session_id);
      if (!session) continue;
      const source = sourceFromSession(session);
      const stats = sourceStats.get(source)!;
      stats.checkouts++;
      sourceStats.set(source, stats);
    }

    for (const purchase of purchases || []) {
      const session = sessionMap.get(purchase.session_id);
      if (!session) continue;
      const source = sourceFromSession(session);
      const stats = sourceStats.get(source)!;
      stats.purchases++;
      stats.revenue += parseFloat(purchase.order_value?.toString() || '0');
      sourceStats.set(source, stats);
    }

    const totalVisits = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.visits, 0);
    const totalRevenue = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.revenue, 0);
    const totalCheckouts = Array.from(sourceStats.values()).reduce((sum, s) => sum + s.checkouts, 0);

    const sourcesTable = Array.from(sourceStats.entries())
      .map(([source, stats]) => {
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
          rpv,
        };
      })
      .sort((a, b) => b.visits - a.visits);

    const stats = {
      visits: totalVisits,
      revenue: totalRevenue,
      checkouts: totalCheckouts,
      conversion_rate: totalVisits > 0 ? (totalCheckouts / totalVisits) * 100 : 0,
      aov: totalCheckouts > 0 ? totalRevenue / totalCheckouts : 0,
      rpv: totalVisits > 0 ? totalRevenue / totalVisits : 0,
    };

    return NextResponse.json({
      stats,
      timeSeries,
      sourcesTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString(),
      },
    });
  } catch (error) {
    console.error('Admin traffic sources analytics error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
