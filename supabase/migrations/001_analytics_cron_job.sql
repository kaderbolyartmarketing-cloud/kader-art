-- Migration: Set up hourly analytics aggregation cron job
-- Run this in Supabase SQL Editor after deploying the edge function

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Option 1: Direct database function call (Simpler, recommended)
-- This calls the SQL function directly without going through Edge Function
SELECT cron.schedule(
  'aggregate-analytics-hourly-direct',
  '0 * * * *',  -- Run at minute 0 of every hour
  $$
  SELECT aggregate_analytics_events(
    CURRENT_DATE, 
    EXTRACT(HOUR FROM NOW())::int
  );
  $$
);

-- Option 2: HTTP call to Edge Function (More complex, better logging)
-- Uncomment and use this if you prefer to use the Edge Function
-- Replace YOUR_PROJECT_REF. The secret key (sb_secret_...) goes on the `apikey` header, not
-- `Authorization: Bearer`. Store it in Vault under the name `secret_key` instead of pasting it here:
--   select vault.create_secret('sb_secret_...', 'secret_key');
/*
SELECT cron.schedule(
  'aggregate-analytics-hourly-http',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/aggregate-analytics',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'secret_key')
    ),
    body := jsonb_build_object(
      'date', CURRENT_DATE::text,
      'hour', EXTRACT(HOUR FROM NOW())::int
    )
  ) AS request_id;
  $$
);
*/

-- Verify the cron job was created
SELECT * FROM cron.job WHERE jobname LIKE 'aggregate-analytics%';

