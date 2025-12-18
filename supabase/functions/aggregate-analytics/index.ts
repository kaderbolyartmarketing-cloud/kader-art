// Supabase Edge Function: Aggregate Analytics Events
// This function runs hourly to aggregate analytics events into analytics_aggregates table

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get Supabase client with service role key (bypasses RLS)
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get the target date and hour from query params or use current
    const url = new URL(req.url)
    const targetDate = url.searchParams.get('date') || new Date().toISOString().split('T')[0]
    const targetHour = url.searchParams.get('hour') ? parseInt(url.searchParams.get('hour')!) : null

    console.log(`Aggregating analytics for date: ${targetDate}, hour: ${targetHour || 'all'}`)

    // Call the aggregation function
    // If hour is provided, aggregate for that specific hour
    // If hour is null, aggregate for the entire day
    const { data, error } = await supabase.rpc('aggregate_analytics_events', {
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
          details: error.message 
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('Aggregation completed successfully')

    return new Response(
      JSON.stringify({ 
        success: true,
        date: targetDate,
        hour: targetHour,
        message: 'Analytics aggregated successfully'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

