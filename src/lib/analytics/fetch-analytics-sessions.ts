import type { SupabaseClient } from '@supabase/supabase-js';

export async function fetchAnalyticsSessionsInRange<T extends Record<string, unknown>>(
  supabase: SupabaseClient,
  columns: string,
  startIso: string,
  endIso: string
): Promise<T[]> {
  const all: T[] = [];
  const pageSize = 1000;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('analytics_sessions')
      .select(columns)
      .gte('started_at', startIso)
      .lte('started_at', endIso)
      .order('started_at', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data?.length) break;
    all.push(...(data as unknown as T[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return all;
}
