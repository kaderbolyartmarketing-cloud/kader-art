// Supabase Edge Function: Aggregate Analytics Events
// This function runs hourly to aggregate analytics events into analytics_aggregates table.
//
// Auth: callers must send a Supabase secret key (sb_secret_...) in the `apikey` header.
// `withSupabase({ auth: 'secret' })` verifies it and provides `ctx.supabaseAdmin`, a client that
// bypasses RLS. Deploy with `--no-verify-jwt` because the platform's JWT check does not understand
// the new keys (see SUPABASE_EDGE_FUNCTION_SETUP.md).
//
// This function is server-to-server only (pg_cron / pg_net), so it sends no CORS headers.

import { withSupabase } from 'npm:@supabase/server@1'

const jsonHeaders = { 'Content-Type': 'application/json' }

export default {
  fetch: withSupabase({ auth: 'secret' }, async (req, ctx) => {
    try {
      // Get the target date and hour from query params or use current
      const url = new URL(req.url)
      const targetDate = url.searchParams.get('date') || new Date().toISOString().split('T')[0]
      const targetHour = url.searchParams.get('hour') ? parseInt(url.searchParams.get('hour')!) : null

      console.log(`Aggregating analytics for date: ${targetDate}, hour: ${targetHour || 'all'}`)

      // Call the aggregation function
      // If hour is provided, aggregate for that specific hour
      // If hour is null, aggregate for the entire day
      const { error } = await ctx.supabaseAdmin.rpc('aggregate_analytics_events', {
        target_date: targetDate,
        target_hour: targetHour,
      })

      // Note: aggregate_analytics_events returns void, so data will be null on success
      // We check for errors to determine success

      if (error) {
        console.error('Error aggregating analytics:', error)
        return new Response(
          JSON.stringify({
            error: 'Failed to aggregate analytics',
            details: error.message,
          }),
          { status: 500, headers: jsonHeaders }
        )
      }

      console.log('Aggregation completed successfully')

      return new Response(
        JSON.stringify({
          success: true,
          date: targetDate,
          hour: targetHour,
          message: 'Analytics aggregated successfully',
        }),
        { headers: jsonHeaders }
      )
    } catch (error) {
      console.error('Unexpected error:', error)
      return new Response(
        JSON.stringify({
          error: 'Internal server error',
          details: error instanceof Error ? error.message : String(error),
        }),
        { status: 500, headers: jsonHeaders }
      )
    }
  }),
}
