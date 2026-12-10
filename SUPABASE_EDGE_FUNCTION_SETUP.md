# Supabase Edge Function Setup Guide

## Overview

This guide walks you through setting up a Supabase Edge Function to run `aggregate_analytics_events()` hourly. Edge Functions are Deno-based serverless functions that can be triggered by cron jobs.

## Prerequisites

1. Supabase CLI installed
2. Your Supabase project set up
3. A Supabase **secret key** (`sb_secret_...`) from Dashboard → Settings → API Keys (the legacy `service_role` key is being retired in 2027)

## Step 1: Install Supabase CLI

If you don't have the Supabase CLI installed:

```bash
# macOS
brew install supabase/tap/supabase

# Windows (using Scoop)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# Linux
npm install -g supabase
```

Verify installation:
```bash
supabase --version
```

## Step 2: Initialize Supabase in Your Project (if not already done)

```bash
# Login to Supabase
supabase login

# Link your project (you'll need your project ref ID from Supabase dashboard)
supabase link --project-ref your-project-ref-id
```

## Step 3: Deploy the Edge Function

The edge function is already created in `supabase/functions/aggregate-analytics/index.ts`.

Deploy it:

```bash
# Deploy the function (--no-verify-jwt is required: see below)
supabase functions deploy aggregate-analytics --no-verify-jwt
```

**Why `--no-verify-jwt`?** The platform's built-in JWT check only understands the legacy JWT keys.
The function authorizes callers itself with `withSupabase({ auth: 'secret' })` from
`@supabase/server`: it accepts only requests that send a valid Supabase secret key
(`sb_secret_...`) in the `apikey` header and rejects everything else.

The function reads its keys from the `SUPABASE_SECRET_KEYS` variable that Supabase injects
automatically. You do not set any key as a secret yourself. Confirm the variable exists under
Dashboard → Edge Functions → Secrets.

## Step 4: Test the Function Manually

Before setting up the cron job, test the function. The secret key goes in the `apikey` header
(the function is not callable with only a user token or the publishable key):

```bash
# Keep the key in an environment variable so it does not end up in your shell history
read -s SUPABASE_SECRET_KEY && export SUPABASE_SECRET_KEY

# Current date, whole day
curl -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/aggregate-analytics" \
  -H "apikey: $SUPABASE_SECRET_KEY"

# Specific date and hour (query parameters)
curl -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/aggregate-analytics?date=2025-01-15&hour=14" \
  -H "apikey: $SUPABASE_SECRET_KEY"
```

A request without the key, or with the publishable key, should return a 401/403 error.

Note: the function reads `date` and `hour` from the **query string**. A JSON body (as the cron
examples below send) is ignored, so the function aggregates the whole current day each run.

## Step 5: Set Up Cron Job

### Option A: Supabase Dashboard (Recommended)

1. Go to your Supabase Dashboard
2. Navigate to **Database** → **Cron Jobs** (or **Database** → **Extensions** → enable `pg_cron`)
3. Create a new cron job:

Store the secret key in Vault once (so it is not written in plain text in the cron job), then
schedule the job. The key is sent in the `apikey` header, **not** `Authorization: Bearer`:

```sql
-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Run once, with your real secret key (sb_secret_...)
SELECT vault.create_secret('sb_secret_...', 'secret_key');

-- Create cron job to run hourly
SELECT cron.schedule(
  'aggregate-analytics-hourly',
  '0 * * * *',  -- Run at minute 0 of every hour (e.g., 1:00, 2:00, 3:00)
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
```

**Important**: Replace `YOUR_PROJECT_REF` with your Supabase project reference ID.

If a cron job from before this migration still sends `'Authorization', 'Bearer <service_role key>'`,
unschedule it (`SELECT cron.unschedule('aggregate-analytics-hourly');`) and create it again as above.
The new secret keys are rejected on the `Authorization` header.

### Option B: HTTP Request via pg_cron (Alternative)

If the above doesn't work, you can call the function via HTTP:

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS http;

-- Schedule hourly aggregation
SELECT cron.schedule(
  'aggregate-analytics-hourly',
  '0 * * * *',
  $$
  SELECT aggregate_analytics_events(CURRENT_DATE, EXTRACT(HOUR FROM NOW())::int);
  $$
);
```

**Note**: This directly calls the database function instead of the Edge Function, which is simpler but doesn't provide the same logging/error handling.

## Step 6: Verify Cron Job is Running

Check if the cron job is scheduled:

```sql
SELECT * FROM cron.job WHERE jobname = 'aggregate-analytics-hourly';
```

Check cron job history:

```sql
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'aggregate-analytics-hourly')
ORDER BY start_time DESC
LIMIT 10;
```

## Step 7: Monitor Aggregation

### Check Aggregation Results

```sql
-- View recent aggregates
SELECT * FROM analytics_aggregates 
ORDER BY date DESC, hour DESC 
LIMIT 20;

-- Check if today's data is being aggregated
SELECT 
  date,
  hour,
  visits,
  pageviews,
  purchases,
  revenue,
  updated_at
FROM analytics_aggregates
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC, hour DESC;
```

### Check Edge Function Logs

1. Go to Supabase Dashboard → Edge Functions
2. Click on `aggregate-analytics`
3. View the "Logs" tab to see execution history

## Troubleshooting

### Function Not Deploying

```bash
# Check if you're linked to the project
supabase status

# Re-link if needed
supabase link --project-ref your-project-ref-id
```

### Cron Job Not Running

1. **Check pg_cron is enabled:**
```sql
SELECT * FROM pg_extension WHERE extname = 'pg_cron';
```

2. **Check cron job status:**
```sql
SELECT * FROM cron.job WHERE jobname = 'aggregate-analytics-hourly';
```

3. **Check for errors:**
```sql
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'aggregate-analytics-hourly')
ORDER BY start_time DESC
LIMIT 5;
```

### Aggregation Not Working

1. **Test the database function directly:**
```sql
SELECT aggregate_analytics_events(CURRENT_DATE, EXTRACT(HOUR FROM NOW())::int);
```

2. **Check for errors in function:**
```sql
-- Check if there are events to aggregate
SELECT COUNT(*) FROM analytics_events 
WHERE created_at >= CURRENT_DATE 
AND created_at < CURRENT_DATE + INTERVAL '1 day';
```

### Manual Aggregation

You can manually trigger aggregation:

```sql
-- Aggregate current hour
SELECT aggregate_analytics_events(CURRENT_DATE, EXTRACT(HOUR FROM NOW())::int);

-- Aggregate entire current day
SELECT aggregate_analytics_events(CURRENT_DATE, NULL);

-- Aggregate yesterday
SELECT aggregate_analytics_events(CURRENT_DATE - INTERVAL '1 day', NULL);

-- Aggregate specific date and hour
SELECT aggregate_analytics_events('2025-01-15'::date, 14);
```

## Alternative: Using Supabase Scheduled Jobs (New Feature)

Supabase now supports scheduled jobs natively. Check if this is available in your project:

1. Go to Dashboard → Database → Scheduled Jobs
2. Create a new scheduled job
3. Set schedule: `0 * * * *` (hourly)
4. Set function: `aggregate-analytics`
5. Set payload: `{}`

## Security Notes

- **Secret key**: Keep this secret! Never commit it to version control, and never put it in a browser. Use a separate secret key per backend component so one leak only forces one rotation.
- **RLS Policies**: The Edge Function uses the secret key, which bypasses RLS
- **Caller authorization**: The function itself rejects callers that do not present a valid secret key
- **Rate Limiting**: Consider adding rate limiting if calling from external sources

## Cost Considerations

- **Edge Function Invocations**: Free tier includes 500K invocations/month
- **Database Operations**: Aggregation queries are efficient but count toward your database quota
- **Cron Jobs**: Included in Supabase Pro plan ($25/month)

## Next Steps

1. ✅ Deploy the edge function
2. ✅ Set up the cron job
3. ✅ Verify it's running
4. ✅ Monitor the first few executions
5. ✅ Connect your dashboard to use `analytics_aggregates` table

Your analytics aggregation should now run automatically every hour! 🎉

