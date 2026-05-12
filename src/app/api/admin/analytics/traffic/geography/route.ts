import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { resolveAnalyticsDateRange } from '../../../../../../lib/analytics/queries';

/**
 * Country code to name mapping
 */
const COUNTRY_NAMES: Record<string, string> = {
  'US': 'United States',
  'FR': 'France',
  'GB': 'United Kingdom',
  'CA': 'Canada',
  'CN': 'China',
  'JP': 'Japan',
  'NL': 'Netherlands',
  'IE': 'Ireland',
  'DE': 'Germany',
  'AU': 'Australia',
  'IT': 'Italy',
  'ES': 'Spain',
  'BR': 'Brazil',
  'MX': 'Mexico',
  'IN': 'India',
  'KR': 'South Korea',
  'SE': 'Sweden',
  'NO': 'Norway',
  'DK': 'Denmark',
  'FI': 'Finland',
  'PL': 'Poland',
  'BE': 'Belgium',
  'CH': 'Switzerland',
  'AT': 'Austria',
  'PT': 'Portugal',
  'GR': 'Greece',
  'CZ': 'Czech Republic',
  'HU': 'Hungary',
  'RO': 'Romania',
  'BG': 'Bulgaria',
};

/**
 * Country code to flag emoji mapping
 */
const COUNTRY_FLAGS: Record<string, string> = {
  'US': '🇺🇸',
  'FR': '🇫🇷',
  'GB': '🇬🇧',
  'CA': '🇨🇦',
  'CN': '🇨🇳',
  'JP': '🇯🇵',
  'NL': '🇳🇱',
  'IE': '🇮🇪',
  'DE': '🇩🇪',
  'AU': '🇦🇺',
  'IT': '🇮🇹',
  'ES': '🇪🇸',
  'BR': '🇧🇷',
  'MX': '🇲🇽',
  'IN': '🇮🇳',
  'KR': '🇰🇷',
  'SE': '🇸🇪',
  'NO': '🇳🇴',
  'DK': '🇩🇰',
  'FI': '🇫🇮',
  'PL': '🇵🇱',
  'BE': '🇧🇪',
  'CH': '🇨🇭',
  'AT': '🇦🇹',
  'PT': '🇵🇹',
  'GR': '🇬🇷',
  'CZ': '🇨🇿',
  'HU': '🇭🇺',
  'RO': '🇷🇴',
  'BG': '🇧🇬',
};

/**
 * Admin API: Get geography analytics
 * 
 * Query parameters:
 * - period: preset or "Custom"
 * - start, end: optional YYYY-MM-DD; when both valid, overrides period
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
    
    // Query sessions with country codes
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('country_code')
      .gte('started_at', dateRange.startDate.toISOString())
      .lte('started_at', dateRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      return NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 }
      );
    }
    
    // Aggregate visits by country
    const countryCounts = new Map<string, number>();
    (sessions || []).forEach(session => {
      const country = session.country_code || 'Unknown';
      countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
    });
    
    // Build countries table
    const totalVisits = Array.from(countryCounts.values()).reduce((sum, count) => sum + count, 0);
    
    const countriesTable = Array.from(countryCounts.entries())
      .map(([code, count]) => ({
        country_code: code,
        country_name: COUNTRY_NAMES[code] || code,
        flag: COUNTRY_FLAGS[code] || '🌍',
        visits: count,
        percentage: totalVisits > 0 ? (count / totalVisits) * 100 : 0
      }))
      .sort((a, b) => b.visits - a.visits);
    
    return NextResponse.json({
      totalVisits,
      countriesTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin geography analytics error:', error);
    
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
