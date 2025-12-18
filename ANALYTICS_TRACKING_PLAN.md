# Analytics Tracking Architecture Plan

## Overview
This document outlines the architecture for implementing a cookie-based JavaScript pixel that tracks website analytics and stores data in Supabase for the analytics dashboard.

## Architecture Components

### 1. **JavaScript Tracking Pixel** (`public/analytics.js`)
- Lightweight client-side script
- Cookie-based visitor identification
- GDPR-compliant cookie consent handling
- Event tracking for:
  - Pageviews
  - Product views
  - Add to cart
  - Checkout initiation
  - Purchase completion
  - Form submissions
  - Button clicks
- Device/browser fingerprinting (for unique visitor tracking)
- Automatic pageview tracking on page load
- Manual event tracking API

### 2. **Database Schema** (Supabase)
We need several tables to store analytics data:

#### **analytics_events** (Raw Events Table)
- Stores all individual events in real-time
- Used for detailed analysis and historical data
- High write volume

#### **analytics_sessions** (Session Tracking)
- Tracks visitor sessions
- Links events to sessions
- Calculates session duration, bounce rate

#### **analytics_visitors** (Visitor Tracking)
- Unique visitor identification
- First visit date, last visit date
- Device/browser info

#### **analytics_aggregates** (Pre-aggregated Metrics)
- Daily/hourly aggregated metrics
- Reduces query complexity for dashboard
- Updated via database triggers or scheduled jobs

### 3. **API Endpoints** (`/api/analytics`)
- `POST /api/analytics/track` - Receive tracking events
- `GET /api/analytics/consent` - Check cookie consent status
- `POST /api/analytics/consent` - Update consent preferences

### 4. **Real-time Processing**
- **Option A: Real-time** - Write directly to `analytics_events`, aggregate on-demand
  - Pros: Always accurate, real-time data
  - Cons: Slower dashboard queries, higher database load
  
- **Option B: Hybrid** - Write to events, background aggregation (recommended)
  - Pros: Fast dashboard queries, real-time capability
  - Cons: Slightly more complex setup

- **Option C: Batch Processing** - Queue events, batch insert
  - Pros: Very efficient, handles high traffic
  - Cons: Delay in data availability

**Recommendation**: **Option B (Hybrid)** - Best balance of performance and real-time capability

## Data Flow

```
1. User visits website
   ↓
2. analytics.js loads (if consent given)
   ↓
3. Cookie set/read for visitor ID
   ↓
4. Pageview event automatically tracked
   ↓
5. Event sent to /api/analytics/track
   ↓
6. API validates and stores in analytics_events
   ↓
7. Database triggers aggregate into analytics_aggregates
   ↓
8. Dashboard queries analytics_aggregates (fast)
   ↓
9. Detailed views query analytics_events (on-demand)
```

## GDPR Compliance

### Cookie Consent Requirements
- **Essential Cookies**: Always allowed (session management)
- **Analytics Cookies**: Require consent
- Cookie banner integration
- Opt-out functionality
- Data retention policies

### Cookie Types
1. **`_kb_visitor_id`** - Unique visitor identifier (1 year expiry)
2. **`_kb_session_id`** - Session identifier (30 min expiry)
3. **`_kb_consent`** - Consent preferences (1 year expiry)

## Implementation Phases

### Phase 1: Core Tracking (Week 1)
- [ ] Database schema creation
- [ ] Basic JavaScript pixel
- [ ] API endpoint for tracking
- [ ] Cookie consent integration
- [ ] Basic pageview tracking

### Phase 2: Enhanced Tracking (Week 2)
- [ ] Product view tracking
- [ ] Cart event tracking
- [ ] Purchase tracking
- [ ] Form submission tracking
- [ ] Device/browser detection

### Phase 3: Aggregation & Performance (Week 3)
- [ ] Database triggers for aggregation
- [ ] Indexes for query optimization
- [ ] Caching layer (optional)
- [ ] Dashboard integration

### Phase 4: Advanced Features (Week 4)
- [ ] Real-time visitor count
- [ ] Geographic tracking (optional)
- [ ] Campaign tracking
- [ ] A/B test tracking

## Performance Considerations

### Database Optimization
- **Partitioning**: Partition `analytics_events` by date (monthly)
- **Indexes**: 
  - `(event_type, created_at)`
  - `(visitor_id, created_at)`
  - `(session_id, created_at)`
- **Archiving**: Archive events older than 1 year to cold storage

### Query Optimization
- Use materialized views for common aggregations
- Cache frequently accessed metrics
- Limit time ranges for detailed queries

### Rate Limiting
- Prevent abuse with API rate limiting
- Throttle events per session (max 100 events/minute)

## Security Considerations

1. **Input Validation**: Sanitize all event data
2. **Rate Limiting**: Prevent DoS attacks
3. **CORS**: Restrict API access to your domain
4. **Data Privacy**: Hash PII (emails, IPs) if needed
5. **RLS Policies**: Secure database access

## Monitoring & Maintenance

- **Error Tracking**: Log failed tracking events
- **Performance Monitoring**: Track API response times
- **Data Validation**: Periodic checks for data integrity
- **Cleanup Jobs**: Archive old events (monthly)

## Estimated Costs (Supabase)

- **Free Tier**: Up to 500MB database, 2GB bandwidth
- **Pro Tier** ($25/mo): Better for production
  - 8GB database
  - 50GB bandwidth
  - Better performance

**Storage Estimates**:
- ~100 bytes per event
- 10,000 events/day = ~1MB/day = ~30MB/month
- Very manageable on free tier initially

