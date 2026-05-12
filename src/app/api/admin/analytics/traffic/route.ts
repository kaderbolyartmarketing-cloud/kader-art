import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import {
  resolveAnalyticsDateRange,
  getPreviousPeriodRange,
  calculateMoMChange,
  buildVisitsSeriesForChart,
  localDateKey,
} from '../../../../../lib/analytics/queries';
import { classifyTrafficChannel } from '../../../../../lib/analytics/traffic-channel';
import { fetchAnalyticsSessionsInRange } from '../../../../../lib/analytics/fetch-analytics-sessions';

type SessionRow = {
  id: string;
  visitor_id: string | null;
  started_at: string;
  is_bounce: boolean | null;
  referrer_domain: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  country_code: string | null;
};

async function countPageviews(
  supabase: Awaited<ReturnType<typeof createClient>>,
  startIso: string,
  endIso: string
): Promise<number> {
  const { count, error } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('event_type', 'pageview')
    .gte('created_at', startIso)
    .lte('created_at', endIso);

  if (error) throw error;
  return count ?? 0;
}

function sessionTotals(sessions: SessionRow[]) {
  const visits = sessions.length;
  const visitorIds = new Set<string>();
  let bounces = 0;
  for (const s of sessions) {
    if (s.visitor_id) visitorIds.add(s.visitor_id);
    if (s.is_bounce === true) bounces += 1;
  }
  return {
    visits,
    unique_visitors: visitorIds.size,
    sessions: visits,
    bounces,
  };
}

function dailyVisitMap(sessions: SessionRow[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sessions) {
    const key = localDateKey(new Date(s.started_at));
    m.set(key, (m.get(key) || 0) + 1);
  }
  return m;
}

/**
 * Admin API: Get traffic analytics
 *
 * Query parameters:
 * - period: "Last 7 days" | "Last 30 Days" | "Last 3 months" | "Last 6 months" | "Custom"
 * - start, end: optional YYYY-MM-DD (local); when both valid, overrides period (max 366 days)
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 *
 * Metrics are computed from analytics_sessions and analytics_events so the UI
 * matches raw tracking data even when analytics_aggregates is empty.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;

    const period = searchParams.get('period') || 'Last 30 Days';
    const g = searchParams.get('granularity') || 'daily';
    const granularity =
      g === 'weekly' || g === 'monthly' ? g : 'daily';

    const currentRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );
    const previousRange = getPreviousPeriodRange(currentRange);

    const startCur = currentRange.startDate.toISOString();
    const endCur = currentRange.endDate.toISOString();
    const startPrev = previousRange.startDate.toISOString();
    const endPrev = previousRange.endDate.toISOString();

    const [currentSessions, previousSessions, pageviewsCurrent, pageviewsPrevious] =
      await Promise.all([
        fetchAnalyticsSessionsInRange<SessionRow>(
          supabase,
          'id, visitor_id, started_at, is_bounce, referrer_domain, device_type, browser, os, country_code',
          startCur,
          endCur
        ),
        fetchAnalyticsSessionsInRange<SessionRow>(
          supabase,
          'id, visitor_id, started_at, is_bounce, referrer_domain, device_type, browser, os, country_code',
          startPrev,
          endPrev
        ),
        countPageviews(supabase, startCur, endCur),
        countPageviews(supabase, startPrev, endPrev),
      ]);

    const currentTotals = {
      ...sessionTotals(currentSessions),
      pageviews: pageviewsCurrent,
    };
    const previousTotals = {
      ...sessionTotals(previousSessions),
      pageviews: pageviewsPrevious,
    };

    const bounceRate =
      currentTotals.sessions > 0
        ? (currentTotals.bounces / currentTotals.sessions) * 100
        : 0;
    const previousBounceRate =
      previousTotals.sessions > 0
        ? (previousTotals.bounces / previousTotals.sessions) * 100
        : 0;

    const visitsChange = calculateMoMChange(currentTotals.visits, previousTotals.visits);
    const uniqueVisitorsChange = calculateMoMChange(
      currentTotals.unique_visitors,
      previousTotals.unique_visitors
    );
    const pageviewsChange = calculateMoMChange(
      currentTotals.pageviews,
      previousTotals.pageviews
    );
    const bounceRateChange = calculateMoMChange(bounceRate, previousBounceRate);

    const dailyMap = dailyVisitMap(currentSessions);
    const timeSeries = buildVisitsSeriesForChart(
      dailyMap,
      currentRange.startDate,
      currentRange.endDate,
      granularity
    );

    const sourceCounts = new Map<string, number>();
    for (const session of currentSessions) {
      const source = classifyTrafficChannel(session.referrer_domain);
      sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
    }
    const topSources = Array.from(sourceCounts.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);

    const deviceCounts = new Map<string, number>();
    for (const session of currentSessions) {
      const device = (session.device_type || 'unknown').toLowerCase();
      deviceCounts.set(device, (deviceCounts.get(device) || 0) + 1);
    }
    const topDevices = Array.from(deviceCounts.entries())
      .map(([device, count]) => ({ device, count }))
      .sort((a, b) => b.count - a.count);

    const browserCounts = new Map<string, number>();
    for (const session of currentSessions) {
      const browser = session.browser || 'Unknown';
      browserCounts.set(browser, (browserCounts.get(browser) || 0) + 1);
    }
    const topBrowsers = Array.from(browserCounts.entries())
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const osCounts = new Map<string, number>();
    for (const session of currentSessions) {
      const os = session.os || 'Unknown';
      osCounts.set(os, (osCounts.get(os) || 0) + 1);
    }
    const topOS = Array.from(osCounts.entries())
      .map(([os, count]) => ({ os, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const countryCounts = new Map<string, number>();
    for (const session of currentSessions) {
      const country = session.country_code || 'Unknown';
      countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
    }
    const topCountries = Array.from(countryCounts.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return NextResponse.json({
      stats: {
        visits: {
          value: currentTotals.visits,
          change: visitsChange,
        },
        bounce_rate: {
          value: bounceRate,
          change: bounceRateChange,
        },
        unique_visitors: {
          value: currentTotals.unique_visitors,
          change: uniqueVisitorsChange,
        },
        pageviews: {
          value: currentTotals.pageviews,
          change: pageviewsChange,
        },
      },
      timeSeries,
      topSources,
      topDevices,
      topBrowsers,
      topOS,
      topCountries,
      dateRange: {
        start: currentRange.startDate.toISOString(),
        end: currentRange.endDate.toISOString(),
      },
    });
  } catch (error) {
    console.error('Admin traffic analytics error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
