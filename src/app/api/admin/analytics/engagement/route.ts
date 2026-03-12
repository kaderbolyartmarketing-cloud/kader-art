import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { getDateRange, formatDuration, calculateBounceRate } from '../../../../../lib/analytics/queries';

/**
 * Admin API: Get engagement analytics
 * 
 * Query parameters:
 * - period: "Last 7 days" | "Last 30 Days" | "Last 3 months" | "Last 6 months"
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const period = searchParams.get('period') || 'Last 30 Days';
    const dateRange = getDateRange(period);
    
    // Query pageview events
    const { data: pageviews, error: pageviewsError } = await supabase
      .from('analytics_events')
      .select('page_path, page_title, session_id, created_at')
      .eq('event_type', 'pageview')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString())
      .order('created_at', { ascending: false });
    
    if (pageviewsError) {
      console.error('Error fetching pageviews:', pageviewsError);
      return NextResponse.json(
        { error: 'Failed to fetch pageviews' },
        { status: 500 }
      );
    }
    
    // Query sessions for bounce/exit rate calculations
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, is_bounce, entry_page, exit_page, duration_seconds, pageviews')
      .gte('started_at', dateRange.startDate.toISOString())
      .lte('started_at', dateRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      return NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 }
      );
    }
    
    // Aggregate pageviews by page path
    const pageStats = new Map<string, {
      views: number;
      sessions: Set<string>;
      entrySessions: Set<string>;
      exitSessions: Set<string>;
      durations: number[];
    }>();
    
    const sessionMap = new Map((sessions || []).map(s => [s.id, s]));
    
    (pageviews || []).forEach(pv => {
      const path = pv.page_path || '/';
      const sessionId = pv.session_id;
      
      if (!pageStats.has(path)) {
        pageStats.set(path, {
          views: 0,
          sessions: new Set(),
          entrySessions: new Set(),
          exitSessions: new Set(),
          durations: []
        });
      }
      
      const stats = pageStats.get(path)!;
      stats.views++;
      if (sessionId) {
        stats.sessions.add(sessionId);
        
        const session = sessionMap.get(sessionId);
        if (session) {
          if (session.entry_page === path) {
            stats.entrySessions.add(sessionId);
          }
          if (session.exit_page === path) {
            stats.exitSessions.add(sessionId);
          }
          if (session.duration_seconds) {
            stats.durations.push(session.duration_seconds);
          }
        }
      }
    });
    
    // Calculate page averages
    const totalSessions = (sessions || []).length;
    const totalBounces = (sessions || []).filter(s => s.is_bounce).length;
    const totalExits = (sessions || []).length; // All sessions have an exit
    const avgDuration = (sessions || []).reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / totalSessions || 0;
    
    const pageAverages = {
      time_on_page: avgDuration,
      bounce_rate: calculateBounceRate(totalBounces, totalSessions),
      exit_rate: totalSessions > 0 ? (totalExits / totalSessions) * 100 : 0
    };
    
    // Build pages table
    const pagesTable = Array.from(pageStats.entries())
      .map(([path, stats]) => {
        const pageSessions = Array.from(stats.sessions);
        const pageBounces = pageSessions.filter(sid => {
          const session = sessionMap.get(sid);
          return session?.is_bounce && session?.entry_page === path;
        }).length;
        
        const bounceRate = pageSessions.length > 0
          ? (pageBounces / pageSessions.length) * 100
          : 0;
        
        const exitRate = pageSessions.length > 0
          ? (stats.exitSessions.size / pageSessions.length) * 100
          : 0;
        
        const avgTimeOnPage = stats.durations.length > 0
          ? stats.durations.reduce((sum, d) => sum + d, 0) / stats.durations.length
          : 0;
        
        // Get page title from first pageview
        const firstPageview = (pageviews || []).find(pv => pv.page_path === path);
        const pageTitle = firstPageview?.page_title || path.split('/').pop() || 'Home';
        
        return {
          path,
          title: pageTitle.length > 30 ? pageTitle.substring(0, 30) + '...' : pageTitle,
          views: stats.views,
          time_on_page: avgTimeOnPage,
          bounce_rate: bounceRate,
          exit_rate: exitRate
        };
      })
      .sort((a, b) => b.views - a.views);
    
    // Build top pageviews chart data (top 8 pages)
    const topPagesChart = pagesTable.slice(0, 8).map(page => ({
      label: page.title,
      value: page.views,
      height: 0 // Will be calculated on frontend
    }));
    
    // Calculate max for height calculation
    const maxViews = topPagesChart.length > 0
      ? Math.max(...topPagesChart.map(p => p.value))
      : 0;
    
    topPagesChart.forEach(page => {
      page.height = maxViews > 0 ? (page.value / maxViews) * 100 : 0;
    });
    
    // Calculate total pageviews
    const totalPageviews = pagesTable.reduce((sum, p) => sum + p.views, 0);
    
    return NextResponse.json({
      pageAverages,
      topPagesChart,
      pagesTable,
      totalPageviews,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin engagement analytics error:', error);
    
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
