/**
 * Analytics Query Utilities
 * Helper functions for analytics data processing
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/**
 * Convert period string to date range
 */
export function getDateRange(period: string): DateRange {
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);
  
  const startDate = new Date();
  
  switch (period) {
    case 'Last 7 days':
      startDate.setDate(startDate.getDate() - 7);
      break;
    case 'Last 30 Days':
      startDate.setDate(startDate.getDate() - 30);
      break;
    case 'Last 3 months':
      startDate.setMonth(startDate.getMonth() - 3);
      break;
    case 'Last 6 months':
      startDate.setMonth(startDate.getMonth() - 6);
      break;
    default:
      // Default to last 30 days
      startDate.setDate(startDate.getDate() - 30);
  }
  
  startDate.setHours(0, 0, 0, 0);
  
  return { startDate, endDate };
}

/**
 * Get previous period date range for month-over-month comparison
 */
export function getPreviousPeriodRange(currentRange: DateRange): DateRange {
  const duration = currentRange.endDate.getTime() - currentRange.startDate.getTime();
  const endDate = new Date(currentRange.startDate);
  endDate.setMilliseconds(endDate.getMilliseconds() - 1);
  const startDate = new Date(endDate.getTime() - duration);
  
  return { startDate, endDate };
}

/**
 * Calculate month-over-month percentage change
 */
export function calculateMoMChange(current: number, previous: number): {
  value: number;
  isPositive: boolean;
  display: string;
} {
  if (previous === 0) {
    return {
      value: current > 0 ? 100 : 0,
      isPositive: current > 0,
      display: current > 0 ? '+100%' : '0%'
    };
  }
  
  const change = ((current - previous) / previous) * 100;
  const isPositive = change >= 0;
  const display = `${isPositive ? '+' : ''}${change.toFixed(0)}%`;
  
  return {
    value: Math.abs(change),
    isPositive,
    display
  };
}

/**
 * Format number with K/M suffixes
 */
export function formatNumber(value: number): string {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return value.toString();
}

/**
 * Format number without decimal for large numbers
 */
export function formatNumberCompact(value: number): string {
  if (value >= 1000000) {
    return `${Math.round(value / 1000000)}M`;
  }
  if (value >= 1000) {
    return `${Math.round(value / 1000)}K`;
  }
  return value.toString();
}

/**
 * Parse search keywords from sessions
 * Extracts from utm_term and referrer URLs
 */
export function parseSearchKeywords(sessions: Array<{
  utm_term?: string | null;
  referrer?: string | null;
  referrer_domain?: string | null;
}>): Map<string, { count: number; pages: Set<string> }> {
  const keywords = new Map<string, { count: number; pages: Set<string> }>();
  
  sessions.forEach(session => {
    // Extract from UTM term
    if (session.utm_term) {
      const keyword = session.utm_term.toLowerCase().trim();
      if (keyword) {
        const existing = keywords.get(keyword) || { count: 0, pages: new Set() };
        existing.count++;
        keywords.set(keyword, existing);
      }
    }
    
    // Extract from referrer URL (e.g., google.com/search?q=...)
    if (session.referrer && session.referrer_domain) {
      const domain = session.referrer_domain.toLowerCase();
      if (domain.includes('google') || domain.includes('bing') || domain.includes('yahoo')) {
        try {
          const url = new URL(session.referrer);
          const queryParam = url.searchParams.get('q') || url.searchParams.get('query');
          if (queryParam) {
            const keyword = queryParam.toLowerCase().trim();
            if (keyword) {
              const existing = keywords.get(keyword) || { count: 0, pages: new Set() };
              existing.count++;
              keywords.set(keyword, existing);
            }
          }
        } catch {
          // Invalid URL, skip
        }
      }
    }
  });
  
  return keywords;
}

/**
 * Group time series data by granularity
 */
export function groupByTimeGranularity<T extends { date: Date; [key: string]: any }>(
  data: T[],
  granularity: 'daily' | 'weekly' | 'monthly'
): T[] {
  if (granularity === 'daily') {
    return data;
  }
  
  const grouped = new Map<string, T>();
  
  data.forEach(item => {
    const date = new Date(item.date);
    let key: string;
    
    if (granularity === 'weekly') {
      // Get start of week (Monday)
      const dayOfWeek = date.getDay();
      const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const weekStart = new Date(date.setDate(diff));
      weekStart.setHours(0, 0, 0, 0);
      key = weekStart.toISOString().split('T')[0];
    } else {
      // Monthly
      key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }
    
    const existing = grouped.get(key);
    if (existing) {
      // Merge numeric values
      Object.keys(item).forEach(k => {
        if (k !== 'date' && typeof item[k] === 'number') {
          (existing as any)[k] = ((existing as any)[k] || 0) + item[k];
        }
      });
    } else {
      grouped.set(key, { ...item, date: new Date(key) });
    }
  });
  
  return Array.from(grouped.values()).sort((a, b) => 
    a.date.getTime() - b.date.getTime()
  );
}

/**
 * Generate X-axis labels for charts based on date range and granularity
 */
export function generateXAxisLabels(
  startDate: Date,
  endDate: Date,
  granularity: 'daily' | 'weekly' | 'monthly'
): Array<{ label: string; fullLabel: string }> {
  const labels: Array<{ label: string; fullLabel: string }> = [];
  const current = new Date(startDate);
  
  while (current <= endDate) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    if (granularity === 'daily') {
      const day = current.getDate();
      const month = monthNames[current.getMonth()];
      const isFirstOfMonth = day === 1;
      labels.push({
        label: isFirstOfMonth ? `${day}\n${month}` : day.toString(),
        fullLabel: `${month} ${day}`
      });
      current.setDate(current.getDate() + 1);
    } else if (granularity === 'weekly') {
      const weekStart = new Date(current);
      const weekEnd = new Date(current);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const startMonth = monthNames[weekStart.getMonth()];
      const endMonth = monthNames[weekEnd.getMonth()];
      labels.push({
        label: `${weekStart.getDate()}\n${startMonth}`,
        fullLabel: `${startMonth} ${weekStart.getDate()} - ${endMonth} ${weekEnd.getDate()}`
      });
      current.setDate(current.getDate() + 7);
    } else {
      // Monthly
      const month = monthNames[current.getMonth()];
      labels.push({
        label: month,
        fullLabel: `${month} ${current.getFullYear()}`
      });
      current.setMonth(current.getMonth() + 1);
    }
  }
  
  return labels;
}

/** Calendar day in the runtime's local timezone (groups session timestamps for charts). */
export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Visit counts per chart bucket — aligns point count and bucketing with {@link generateXAxisLabels}.
 */
export function buildVisitsSeriesForChart(
  dailyVisitsByDate: Map<string, number>,
  startDate: Date,
  endDate: Date,
  granularity: 'daily' | 'weekly' | 'monthly'
): Array<{ date: string; visits: number }> {
  const series: Array<{ date: string; visits: number }> = [];
  const current = new Date(startDate);

  while (current <= endDate) {
    if (granularity === 'daily') {
      const key = localDateKey(current);
      series.push({
        date: key,
        visits: dailyVisitsByDate.get(key) ?? 0,
      });
      current.setDate(current.getDate() + 1);
    } else if (granularity === 'weekly') {
      const weekEnd = new Date(current);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const bucketEnd = weekEnd <= endDate ? weekEnd : endDate;
      let visits = 0;
      const walk = new Date(current);
      walk.setHours(0, 0, 0, 0);
      while (walk <= bucketEnd) {
        const key = localDateKey(walk);
        visits += dailyVisitsByDate.get(key) ?? 0;
        walk.setDate(walk.getDate() + 1);
      }
      series.push({
        date: localDateKey(current),
        visits,
      });
      current.setDate(current.getDate() + 7);
    } else {
      const y = current.getFullYear();
      const m = current.getMonth();
      const monthEnd = new Date(y, m + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);
      const bucketEnd = monthEnd < endDate ? monthEnd : endDate;
      let visits = 0;
      const walk = new Date(current);
      walk.setHours(0, 0, 0, 0);
      while (walk <= bucketEnd) {
        const key = localDateKey(walk);
        visits += dailyVisitsByDate.get(key) ?? 0;
        walk.setDate(walk.getDate() + 1);
      }
      series.push({
        date: `${y}-${String(m + 1).padStart(2, '0')}-01`,
        visits,
      });
      current.setMonth(current.getMonth() + 1);
    }
  }

  return series;
}

type LinePoint = { date: string; visits: number };

/**
 * Generate an SVG line path.
 * Supports:
 * 1) (points, maxValue) legacy usage from analytics charts
 * 2) (values, width, height) numeric usage
 */
export function generateLinePath(data: LinePoint[], maxValue: number): string;
export function generateLinePath(values: number[], width: number, height: number): string;
export function generateLinePath(
  dataOrValues: LinePoint[] | number[],
  maxOrWidth: number,
  maybeHeight?: number
): string {
  if (!dataOrValues.length) return '';

  // Legacy signature: (points, maxValue)
  if (typeof dataOrValues[0] === 'object') {
    const points = dataOrValues as LinePoint[];
    const width = 1200;
    const height = 300;
    const maxValue = Math.max(maxOrWidth, 1);
    const stepX = points.length > 1 ? width / (points.length - 1) : width;

    return points
      .map((point, index) => {
        const x = index * stepX;
        const y = height - (point.visits / maxValue) * height;
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }

  // Numeric signature: (values, width, height)
  const values = dataOrValues as number[];
  const width = maxOrWidth;
  const height = maybeHeight ?? 300;

  if (values.length === 1) return `M 0 ${height / 2}`;

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = Math.max(maxValue - minValue, 1);
  const stepX = width / (values.length - 1);

  return values
    .map((value, index) => {
      const x = index * stepX;
      const normalizedY = (value - minValue) / range;
      const y = height - normalizedY * height;
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');
}

/**
 * Calculate bounce rate
 */
export function calculateBounceRate(bounces: number, sessions: number): number {
  if (sessions === 0) return 0;
  return (bounces / sessions) * 100;
}

/**
 * Calculate conversion rate
 */
export function calculateConversionRate(conversions: number, total: number): number {
  if (total === 0) return 0;
  return (conversions / total) * 100;
}

/**
 * Format duration in seconds to MM:SS format
 */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Format currency
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}
