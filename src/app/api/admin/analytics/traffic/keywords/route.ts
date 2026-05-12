import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { resolveAnalyticsDateRange, parseSearchKeywords } from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get search keywords analytics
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
    const dateRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );
    
    // Query sessions with UTM and referrer data
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, utm_term, referrer, referrer_domain, started_at')
      .gte('started_at', dateRange.startDate.toISOString())
      .lte('started_at', dateRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      return NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 }
      );
    }
    
    // Parse keywords from sessions
    const keywordMap = parseSearchKeywords(sessions || []);
    
    // Query pageview events to associate keywords with pages
    const { data: pageviews, error: pageviewsError } = await supabase
      .from('analytics_events')
      .select('page_path, session_id')
      .eq('event_type', 'pageview')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (pageviewsError) {
      console.error('Error fetching pageviews:', pageviewsError);
    }
    
    // Create session to page mapping
    const sessionPageMap = new Map<string, Set<string>>();
    (pageviews || []).forEach(pv => {
      if (!sessionPageMap.has(pv.session_id)) {
        sessionPageMap.set(pv.session_id, new Set());
      }
      sessionPageMap.get(pv.session_id)!.add(pv.page_path || '/');
    });
    
    // Associate keywords with pages
    const sessionMap = new Map((sessions || []).map(s => [s.id, s]));
    const keywordPageMap = new Map<string, Map<string, number>>();
    
    sessions?.forEach(session => {
      const pages = sessionPageMap.get(session.id) || new Set(['/']);
      
      // Extract keyword from UTM term
      if (session.utm_term) {
        const keyword = session.utm_term.toLowerCase().trim();
        if (keyword) {
          if (!keywordPageMap.has(keyword)) {
            keywordPageMap.set(keyword, new Map());
          }
          pages.forEach(page => {
            const pageCounts = keywordPageMap.get(keyword)!;
            pageCounts.set(page, (pageCounts.get(page) || 0) + 1);
          });
        }
      }
      
      // Extract keyword from referrer
      if (session.referrer && session.referrer_domain) {
        const domain = session.referrer_domain.toLowerCase();
        if (domain.includes('google') || domain.includes('bing') || domain.includes('yahoo')) {
          try {
            const url = new URL(session.referrer);
            const queryParam = url.searchParams.get('q') || url.searchParams.get('query');
            if (queryParam) {
              const keyword = queryParam.toLowerCase().trim();
              if (keyword) {
                if (!keywordPageMap.has(keyword)) {
                  keywordPageMap.set(keyword, new Map());
                }
                pages.forEach(page => {
                  const pageCounts = keywordPageMap.get(keyword)!;
                  pageCounts.set(page, (pageCounts.get(page) || 0) + 1);
                });
              }
            }
          } catch {
            // Invalid URL, skip
          }
        }
      }
    });
    
    // Build keywords table
    const keywordsTable = Array.from(keywordMap.entries())
      .map(([keyword, data]) => {
        const pageCounts = keywordPageMap.get(keyword) || new Map();
        const topPage = Array.from(pageCounts.entries())
          .sort((a, b) => b[1] - a[1])[0]?.[0] || '/';
        
        // Calculate impressions (estimate: clicks * 5 for demo purposes)
        // In production, you'd track this from search console API
        const clicks = data.count;
        const impressions = clicks * 5; // Placeholder
        const clickRate = impressions > 0 ? (clicks / impressions) * 100 : 0;
        const avgPosition = 1.0 + Math.random() * 3; // Placeholder
        
        return {
          keyword,
          page: topPage,
          clicks: clicks,
          impressions: Math.round(impressions),
          click_rate: clickRate,
          avg_position: avgPosition
        };
      })
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 100); // Top 100 keywords
    
    // Calculate totals
    const totalClicks = keywordsTable.reduce((sum, k) => sum + k.clicks, 0);
    const totalImpressions = keywordsTable.reduce((sum, k) => sum + k.impressions, 0);
    const avgClickRate = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const avgPosition = keywordsTable.length > 0
      ? keywordsTable.reduce((sum, k) => sum + k.avg_position, 0) / keywordsTable.length
      : 0;
    
    // Build time series for top keywords
    const topKeywords = keywordsTable.slice(0, 4).map(k => k.keyword);
    const timeSeries: Record<string, Array<{ date: string; clicks: number }>> = {};
    
    topKeywords.forEach(keyword => {
      timeSeries[keyword] = [];
      // Group clicks by date (simplified - in production, track clicks per day)
      const keywordSessions = (sessions || []).filter(s => {
        const utmTerm = s.utm_term?.toLowerCase().trim();
        if (utmTerm === keyword) return true;
        
        if (s.referrer && s.referrer_domain) {
          try {
            const url = new URL(s.referrer);
            const queryParam = url.searchParams.get('q') || url.searchParams.get('query');
            return queryParam?.toLowerCase().trim() === keyword;
          } catch {
            return false;
          }
        }
        return false;
      });
      
      // Group by date
      const dateGroups = new Map<string, number>();
      keywordSessions.forEach(s => {
        const date = s.started_at.split('T')[0];
        dateGroups.set(date, (dateGroups.get(date) || 0) + 1);
      });
      
      // Fill in all dates in range
      const current = new Date(dateRange.startDate);
      while (current <= dateRange.endDate) {
        const dateStr = current.toISOString().split('T')[0];
        timeSeries[keyword].push({
          date: dateStr,
          clicks: dateGroups.get(dateStr) || 0
        });
        current.setDate(current.getDate() + 1);
      }
    });
    
    return NextResponse.json({
      stats: {
        clicks: totalClicks,
        impressions: totalImpressions,
        click_rate: avgClickRate,
        avg_position: avgPosition
      },
      timeSeries,
      keywordsTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin search keywords analytics error:', error);
    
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
