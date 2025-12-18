-- ==========================================
-- ANALYTICS TRACKING SCHEMA
-- ==========================================
-- Run this in Supabase SQL Editor to create analytics tables

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- ANALYTICS VISITORS TABLE
-- Tracks unique visitors
-- ==========================================
CREATE TABLE IF NOT EXISTS analytics_visitors (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  visitor_id TEXT UNIQUE NOT NULL, -- Cookie-based visitor ID
  first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total_visits INTEGER DEFAULT 1,
  total_pageviews INTEGER DEFAULT 0,
  device_type TEXT, -- mobile, desktop, tablet
  browser TEXT,
  browser_version TEXT,
  os TEXT,
  os_version TEXT,
  screen_width INTEGER,
  screen_height INTEGER,
  referrer TEXT,
  referrer_domain TEXT,
  country_code TEXT, -- ISO 3166-1 alpha-2
  city TEXT,
  -- Fingerprint data (for privacy, store hash only)
  fingerprint_hash TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_analytics_visitors_visitor_id ON analytics_visitors(visitor_id);
CREATE INDEX idx_analytics_visitors_last_seen ON analytics_visitors(last_seen_at);
CREATE INDEX idx_analytics_visitors_fingerprint ON analytics_visitors(fingerprint_hash);

-- ==========================================
-- ANALYTICS SESSIONS TABLE
-- Tracks individual sessions
-- ==========================================
CREATE TABLE IF NOT EXISTS analytics_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id TEXT UNIQUE NOT NULL,
  visitor_id UUID REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER,
  pageviews INTEGER DEFAULT 1,
  is_bounce BOOLEAN DEFAULT true,
  entry_page TEXT,
  exit_page TEXT,
  referrer TEXT,
  referrer_domain TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  country_code TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_analytics_sessions_session_id ON analytics_sessions(session_id);
CREATE INDEX idx_analytics_sessions_visitor_id ON analytics_sessions(visitor_id);
CREATE INDEX idx_analytics_sessions_started_at ON analytics_sessions(started_at);
CREATE INDEX idx_analytics_sessions_referrer_domain ON analytics_sessions(referrer_domain);

-- ==========================================
-- ANALYTICS EVENTS TABLE
-- Raw event tracking (all events)
-- ==========================================
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_type TEXT NOT NULL, -- pageview, product_view, add_to_cart, checkout, purchase, etc.
  session_id UUID REFERENCES analytics_sessions(id) ON DELETE CASCADE,
  visitor_id UUID REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  
  -- Event data
  page_path TEXT,
  page_title TEXT,
  page_referrer TEXT,
  
  -- Product data (for e-commerce events)
  product_id TEXT,
  product_name TEXT,
  product_category TEXT,
  product_price DECIMAL(10, 2),
  product_quantity INTEGER,
  
  -- Cart data
  cart_value DECIMAL(10, 2),
  cart_items JSONB,
  
  -- Order data
  order_id TEXT,
  order_value DECIMAL(10, 2),
  order_currency TEXT DEFAULT 'USD',
  
  -- Custom event data
  event_properties JSONB,
  
  -- Technical data
  user_agent TEXT,
  ip_address INET,
  country_code TEXT,
  device_type TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partition by month for better performance (optional, can add later)
-- CREATE TABLE analytics_events_2025_01 PARTITION OF analytics_events
--   FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE INDEX idx_analytics_events_event_type ON analytics_events(event_type);
CREATE INDEX idx_analytics_events_created_at ON analytics_events(created_at);
CREATE INDEX idx_analytics_events_session_id ON analytics_events(session_id);
CREATE INDEX idx_analytics_events_visitor_id ON analytics_events(visitor_id);
CREATE INDEX idx_analytics_events_page_path ON analytics_events(page_path);
CREATE INDEX idx_analytics_events_product_id ON analytics_events(product_id) WHERE product_id IS NOT NULL;

-- Composite index for common queries
CREATE INDEX idx_analytics_events_type_date ON analytics_events(event_type, created_at DESC);

-- ==========================================
-- ANALYTICS AGGREGATES TABLE
-- Pre-aggregated metrics for fast dashboard queries
-- ==========================================
CREATE TABLE IF NOT EXISTS analytics_aggregates (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  date DATE NOT NULL,
  hour INTEGER, -- 0-23, NULL for daily aggregates
  
  -- Traffic metrics
  visits INTEGER DEFAULT 0,
  unique_visitors INTEGER DEFAULT 0,
  pageviews INTEGER DEFAULT 0,
  sessions INTEGER DEFAULT 0,
  bounces INTEGER DEFAULT 0,
  
  -- Engagement metrics
  avg_session_duration DECIMAL(10, 2) DEFAULT 0,
  avg_pageviews_per_session DECIMAL(10, 2) DEFAULT 0,
  bounce_rate DECIMAL(5, 2) DEFAULT 0,
  
  -- E-commerce metrics
  add_to_carts INTEGER DEFAULT 0,
  checkouts INTEGER DEFAULT 0,
  purchases INTEGER DEFAULT 0,
  revenue DECIMAL(10, 2) DEFAULT 0,
  conversion_rate DECIMAL(5, 2) DEFAULT 0,
  
  -- Traffic sources
  direct_visits INTEGER DEFAULT 0,
  social_visits INTEGER DEFAULT 0,
  search_visits INTEGER DEFAULT 0,
  referral_visits INTEGER DEFAULT 0,
  email_visits INTEGER DEFAULT 0,
  
  -- Device breakdown
  mobile_visits INTEGER DEFAULT 0,
  desktop_visits INTEGER DEFAULT 0,
  tablet_visits INTEGER DEFAULT 0,
  
  -- Browser breakdown (store as JSONB for flexibility)
  browser_breakdown JSONB DEFAULT '{}',
  
  -- Top pages (store as JSONB array)
  top_pages JSONB DEFAULT '[]',
  
  -- Top products (store as JSONB array)
  top_products JSONB DEFAULT '[]',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(date, hour)
);

CREATE INDEX idx_analytics_aggregates_date ON analytics_aggregates(date DESC);
CREATE INDEX idx_analytics_aggregates_date_hour ON analytics_aggregates(date DESC, hour);

-- ==========================================
-- ANALYTICS CONSENT TABLE
-- Track user consent preferences
-- ==========================================
CREATE TABLE IF NOT EXISTS analytics_consent (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  consent_given BOOLEAN DEFAULT false,
  consent_type TEXT DEFAULT 'analytics', -- analytics, marketing, etc.
  consent_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_agent TEXT,
  ip_address INET,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(visitor_id, consent_type)
);

CREATE INDEX idx_analytics_consent_visitor_id ON analytics_consent(visitor_id);
CREATE INDEX idx_analytics_consent_consent_given ON analytics_consent(consent_given);

-- ==========================================
-- FUNCTIONS & TRIGGERS
-- ==========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_analytics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_analytics_visitors_updated_at
  BEFORE UPDATE ON analytics_visitors
  FOR EACH ROW EXECUTE FUNCTION update_analytics_updated_at();

CREATE TRIGGER update_analytics_aggregates_updated_at
  BEFORE UPDATE ON analytics_aggregates
  FOR EACH ROW EXECUTE FUNCTION update_analytics_updated_at();

CREATE TRIGGER update_analytics_consent_updated_at
  BEFORE UPDATE ON analytics_consent
  FOR EACH ROW EXECUTE FUNCTION update_analytics_updated_at();

-- Function to update visitor stats
CREATE OR REPLACE FUNCTION update_visitor_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE analytics_visitors
  SET 
    last_seen_at = NOW(),
    total_visits = total_visits + 1,
    updated_at = NOW()
  WHERE id = NEW.visitor_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update visitor stats on new session
CREATE TRIGGER update_visitor_on_session
  AFTER INSERT ON analytics_sessions
  FOR EACH ROW EXECUTE FUNCTION update_visitor_stats();

-- Function to end session (called after 30 minutes of inactivity)
CREATE OR REPLACE FUNCTION end_stale_sessions()
RETURNS void AS $$
BEGIN
  UPDATE analytics_sessions
  SET 
    ended_at = NOW(),
    duration_seconds = EXTRACT(EPOCH FROM (NOW() - started_at))::INTEGER
  WHERE ended_at IS NULL
    AND started_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;

-- Function to aggregate events (can be called via cron or on-demand)
CREATE OR REPLACE FUNCTION aggregate_analytics_events(
  target_date DATE DEFAULT CURRENT_DATE,
  target_hour INTEGER DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  start_time TIMESTAMP WITH TIME ZONE;
  end_time TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Calculate time range
  IF target_hour IS NULL THEN
    start_time := target_date::timestamp;
    end_time := (target_date + INTERVAL '1 day')::timestamp;
  ELSE
    start_time := (target_date::timestamp + (target_hour || ' hours')::interval);
    end_time := start_time + INTERVAL '1 hour';
  END IF;
  
  -- Insert or update aggregates
  INSERT INTO analytics_aggregates (
    date, hour,
    visits, unique_visitors, pageviews, sessions, bounces,
    avg_session_duration, avg_pageviews_per_session, bounce_rate,
    add_to_carts, checkouts, purchases, revenue, conversion_rate,
    direct_visits, social_visits, search_visits, referral_visits, email_visits,
    mobile_visits, desktop_visits, tablet_visits
  )
  SELECT
    target_date,
    target_hour,
    COUNT(DISTINCT s.id) as visits,
    COUNT(DISTINCT s.visitor_id) as unique_visitors,
    COUNT(*) FILTER (WHERE e.event_type = 'pageview') as pageviews,
    COUNT(DISTINCT s.id) as sessions,
    COUNT(*) FILTER (WHERE s.is_bounce = true) as bounces,
    AVG(s.duration_seconds) FILTER (WHERE s.duration_seconds IS NOT NULL) as avg_session_duration,
    AVG(s.pageviews) FILTER (WHERE s.pageviews > 0) as avg_pageviews_per_session,
    (COUNT(*) FILTER (WHERE s.is_bounce = true)::DECIMAL / NULLIF(COUNT(DISTINCT s.id), 0) * 100) as bounce_rate,
    COUNT(*) FILTER (WHERE e.event_type = 'add_to_cart') as add_to_carts,
    COUNT(*) FILTER (WHERE e.event_type = 'checkout') as checkouts,
    COUNT(*) FILTER (WHERE e.event_type = 'purchase') as purchases,
    COALESCE(SUM(e.order_value) FILTER (WHERE e.event_type = 'purchase'), 0) as revenue,
    (COUNT(*) FILTER (WHERE e.event_type = 'purchase')::DECIMAL / NULLIF(COUNT(*) FILTER (WHERE e.event_type = 'checkout'), 0) * 100) as conversion_rate,
    COUNT(DISTINCT s.id) FILTER (WHERE s.referrer_domain IS NULL OR s.referrer_domain = '') as direct_visits,
    COUNT(DISTINCT s.id) FILTER (WHERE s.referrer_domain IN ('facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com')) as social_visits,
    COUNT(DISTINCT s.id) FILTER (WHERE s.referrer_domain IN ('google.com', 'bing.com', 'yahoo.com')) as search_visits,
    COUNT(DISTINCT s.id) FILTER (WHERE s.referrer_domain IS NOT NULL AND s.referrer_domain NOT IN ('facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com', 'google.com', 'bing.com', 'yahoo.com')) as referral_visits,
    0 as email_visits, -- TODO: Track email campaigns
    COUNT(DISTINCT s.id) FILTER (WHERE s.device_type = 'mobile') as mobile_visits,
    COUNT(DISTINCT s.id) FILTER (WHERE s.device_type = 'desktop') as desktop_visits,
    COUNT(DISTINCT s.id) FILTER (WHERE s.device_type = 'tablet') as tablet_visits
  FROM analytics_events e
  JOIN analytics_sessions s ON e.session_id = s.id
  WHERE e.created_at >= start_time AND e.created_at < end_time
  ON CONFLICT (date, hour) 
  DO UPDATE SET
    visits = EXCLUDED.visits,
    unique_visitors = EXCLUDED.unique_visitors,
    pageviews = EXCLUDED.pageviews,
    sessions = EXCLUDED.sessions,
    bounces = EXCLUDED.bounces,
    avg_session_duration = EXCLUDED.avg_session_duration,
    avg_pageviews_per_session = EXCLUDED.avg_pageviews_per_session,
    bounce_rate = EXCLUDED.bounce_rate,
    add_to_carts = EXCLUDED.add_to_carts,
    checkouts = EXCLUDED.checkouts,
    purchases = EXCLUDED.purchases,
    revenue = EXCLUDED.revenue,
    conversion_rate = EXCLUDED.conversion_rate,
    direct_visits = EXCLUDED.direct_visits,
    social_visits = EXCLUDED.social_visits,
    search_visits = EXCLUDED.search_visits,
    referral_visits = EXCLUDED.referral_visits,
    email_visits = EXCLUDED.email_visits,
    mobile_visits = EXCLUDED.mobile_visits,
    desktop_visits = EXCLUDED.desktop_visits,
    tablet_visits = EXCLUDED.tablet_visits,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================

-- Enable RLS on all tables
ALTER TABLE analytics_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_aggregates ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_consent ENABLE ROW LEVEL SECURITY;

-- Public read access (for tracking pixel)
CREATE POLICY "Allow public read on analytics_visitors" ON analytics_visitors
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on analytics_visitors" ON analytics_visitors
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on analytics_visitors" ON analytics_visitors
  FOR UPDATE USING (true);

-- Public access for sessions
CREATE POLICY "Allow public access on analytics_sessions" ON analytics_sessions
  FOR ALL USING (true);

-- Public access for events
CREATE POLICY "Allow public insert on analytics_events" ON analytics_events
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on analytics_events" ON analytics_events
  FOR SELECT USING (true);

-- Public access for consent
CREATE POLICY "Allow public access on analytics_consent" ON analytics_consent
  FOR ALL USING (true);

-- Admin-only access for aggregates (read-only for now, can expand later)
CREATE POLICY "Admins can read analytics aggregates" ON analytics_aggregates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

-- Admin-only access for detailed analytics queries
CREATE POLICY "Admins can read analytics data" ON analytics_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

-- ==========================================
-- NOTES
-- ==========================================
-- 1. Run this script in Supabase SQL Editor
-- 2. Set up a cron job (Supabase Edge Functions) to call aggregate_analytics_events() hourly
-- 3. Consider archiving old events (>1 year) to reduce table size
-- 4. Monitor table sizes and add partitioning if needed
-- 5. Adjust RLS policies based on your security requirements

