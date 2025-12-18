# Quick Setup: Analytics Aggregation

## 🚀 Fastest Method (Recommended)

The simplest way to set up hourly aggregation is to call the database function directly via pg_cron.

### Step 1: Enable pg_cron Extension

Run this in Supabase SQL Editor:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

### Step 2: Create the Cron Job

Run this in Supabase SQL Editor:

```sql
SELECT cron.schedule(
  'aggregate-analytics-hourly',
  '0 * * * *',  -- Every hour at minute 0
  $$
  SELECT aggregate_analytics_events(
    CURRENT_DATE, 
    EXTRACT(HOUR FROM NOW())::int
  );
  $$
);
```

That's it! ✅ The aggregation will now run automatically every hour.

## 🧪 Test It

### Test the aggregation function manually:

```sql
-- Aggregate current hour
SELECT aggregate_analytics_events(CURRENT_DATE, EXTRACT(HOUR FROM NOW())::int);

-- Check results
SELECT * FROM analytics_aggregates 
WHERE date = CURRENT_DATE 
ORDER BY hour DESC;
```

### Verify cron job is running:

```sql
-- Check cron job status
SELECT * FROM cron.job WHERE jobname = 'aggregate-analytics-hourly';

-- Check recent runs
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'aggregate-analytics-hourly')
ORDER BY start_time DESC
LIMIT 5;
```

## 📊 Monitor Aggregation

```sql
-- View recent aggregates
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

## 🔧 Troubleshooting

### Cron job not showing up?

1. Make sure pg_cron is enabled:
```sql
SELECT * FROM pg_extension WHERE extname = 'pg_cron';
```

2. Check if you have the right permissions (you need to be a database superuser or have been granted cron job privileges)

### Aggregation not working?

1. **Check if there are events to aggregate:**
```sql
SELECT COUNT(*) FROM analytics_events 
WHERE created_at >= CURRENT_DATE;
```

2. **Test the function manually:**
```sql
SELECT aggregate_analytics_events(CURRENT_DATE, NULL);
```

3. **Check for errors in cron logs:**
```sql
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'aggregate-analytics-hourly')
AND status = 'failed'
ORDER BY start_time DESC;
```

## 🎯 Alternative: Edge Function Method

If you prefer using the Edge Function (better for logging and monitoring), see `SUPABASE_EDGE_FUNCTION_SETUP.md` for detailed instructions.

## ⏰ Cron Schedule Reference

- `0 * * * *` - Every hour at minute 0
- `0 */2 * * *` - Every 2 hours
- `0 0 * * *` - Once daily at midnight
- `*/15 * * * *` - Every 15 minutes (for testing)

## 📝 Next Steps

1. ✅ Set up the cron job
2. ✅ Wait for the next hour to verify it runs
3. ✅ Check `analytics_aggregates` table for new data
4. ✅ Update your dashboard to query `analytics_aggregates` instead of `analytics_events`

Done! Your analytics will now aggregate automatically every hour. 🎉

