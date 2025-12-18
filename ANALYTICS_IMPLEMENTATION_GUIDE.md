# Analytics Implementation Guide

## ✅ What's Been Created

### 1. **Database Schema** (`supabase-analytics-schema.sql`)
Complete analytics database schema with:
- `analytics_visitors` - Unique visitor tracking
- `analytics_sessions` - Session management
- `analytics_events` - Raw event storage
- `analytics_aggregates` - Pre-aggregated metrics for fast dashboard queries
- `analytics_consent` - GDPR consent tracking
- Database functions for aggregation
- Row Level Security (RLS) policies

### 2. **JavaScript Tracking Pixel** (`public/analytics.js`)
- Cookie-based visitor identification
- GDPR-compliant consent handling
- Automatic pageview tracking
- Manual event tracking API
- Device/browser detection
- UTM parameter tracking
- Session management (30-minute timeout)

### 3. **API Endpoints**
- `POST /api/analytics/track` - Receive tracking events
- `POST /api/analytics/consent` - Update consent preferences
- `GET /api/analytics/consent` - Check consent status

### 4. **Cookie Consent Banner** (`src/components/cookie-consent.tsx`)
- GDPR-compliant cookie consent UI
- Accept/Decline functionality
- Integrated with tracking pixel

## 🚀 Next Steps

### Step 1: Set Up Database (5 minutes)
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `supabase-analytics-schema.sql`
3. Run the SQL script
4. Verify tables were created (check Table Editor)

### Step 2: Test Basic Tracking (5 minutes)
1. Start your dev server: `npm run dev`
2. Visit your website
3. Accept cookie consent
4. Check Supabase `analytics_events` table - you should see a pageview event

### Step 3: Integrate E-commerce Tracking (30 minutes)

Add tracking to your components:

#### Product View Tracking
```typescript
// In product-show.tsx or product page
useEffect(() => {
  if (window.KaderBolyAnalytics && product) {
    window.KaderBolyAnalytics.trackProductView({
      product_id: product.id,
      product_name: product.title,
      product_category: product.category,
      product_price: product.price,
    });
  }
}, [product]);
```

#### Add to Cart Tracking
```typescript
// In your cart context or add-to-cart component
const handleAddToCart = (item) => {
  // ... existing cart logic ...
  
  if (window.KaderBolyAnalytics) {
    window.KaderBolyAnalytics.trackAddToCart({
      product_id: item.id,
      product_name: item.name,
      product_price: item.price,
      product_quantity: item.quantity,
      cart_value: cart.total,
    });
  }
};
```

#### Checkout Tracking
```typescript
// In checkout component
if (window.KaderBolyAnalytics) {
  window.KaderBolyAnalytics.trackCheckout({
    cart_value: cart.total,
    cart_items: cart.items.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
  });
}
```

#### Purchase Tracking
```typescript
// After successful payment
if (window.KaderBolyAnalytics) {
  window.KaderBolyAnalytics.trackPurchase({
    order_id: order.id,
    order_value: order.total,
    order_currency: 'USD',
    cart_items: order.items,
  });
}
```

### Step 4: Set Up Aggregation (15 minutes)

#### Option A: Supabase Cron (Recommended)
1. Create a Supabase Edge Function for aggregation
2. Set up a cron job to run hourly

#### Option B: Manual Testing First
Run this SQL to test aggregation:
```sql
SELECT aggregate_analytics_events(CURRENT_DATE, NULL);
```

### Step 5: Connect Dashboard to Real Data (1-2 hours)

Update your analytics dashboard pages to query real data:

#### Example: Traffic Analytics Page
```typescript
// src/app/admin/(dashboard)/analytics/traffic/page.tsx
const { data: stats } = await supabase
  .from('analytics_aggregates')
  .select('visits, unique_visitors, pageviews, sessions')
  .gte('date', startDate)
  .lte('date', endDate)
  .order('date', { ascending: false });
```

## 📊 Data Flow

```
User visits site
    ↓
Cookie consent banner appears
    ↓
User accepts → analytics.js loads
    ↓
Pageview event tracked automatically
    ↓
Event sent to /api/analytics/track
    ↓
API creates/updates visitor & session
    ↓
Event stored in analytics_events
    ↓
Hourly aggregation → analytics_aggregates
    ↓
Dashboard queries analytics_aggregates (fast)
```

## 🔍 Available Tracking Methods

```javascript
// Pageview (automatic)
window.KaderBolyAnalytics.trackPageView();

// Product view
window.KaderBolyAnalytics.trackProductView({
  product_id: '123',
  product_name: 'Artwork Title',
  product_price: 1299.99,
});

// Add to cart
window.KaderBolyAnalytics.trackAddToCart({
  product_id: '123',
  cart_value: 1299.99,
});

// Checkout
window.KaderBolyAnalytics.trackCheckout({
  cart_value: 1299.99,
  cart_items: [...],
});

// Purchase
window.KaderBolyAnalytics.trackPurchase({
  order_id: 'ORD-123',
  order_value: 1299.99,
});

// Custom event
window.KaderBolyAnalytics.track('custom_event', {
  custom_property: 'value',
});
```

## 🛡️ GDPR Compliance

- ✅ Cookie consent banner
- ✅ Consent stored in database
- ✅ Tracking only when consent given
- ✅ Opt-out functionality
- ✅ Privacy policy link

## 📈 Performance Considerations

### Database Optimization
- **Indexes**: Already created on common query fields
- **Partitioning**: Can add monthly partitions later if needed
- **Archiving**: Archive events >1 year old

### Aggregation Strategy
- **Real-time**: Write to `analytics_events` immediately
- **Fast queries**: Dashboard reads from `analytics_aggregates`
- **Balance**: Best of both worlds

## 🐛 Troubleshooting

### Events not appearing?
1. Check browser console for errors
2. Verify cookie consent was accepted
3. Check Supabase RLS policies
4. Verify API endpoint is accessible

### Dashboard showing no data?
1. Run aggregation function manually
2. Check date range in queries
3. Verify aggregation cron job is running

## 📝 Next Enhancements

- [ ] Geographic tracking (IP to location)
- [ ] Campaign tracking (UTM parameters)
- [ ] A/B test tracking
- [ ] Real-time visitor count
- [ ] Data export functionality
- [ ] Email alert for spikes/drops

## 💡 Tips

1. **Start Simple**: Get basic pageview tracking working first
2. **Test Locally**: Use Supabase local development if possible
3. **Monitor Costs**: Watch Supabase usage (free tier is generous)
4. **Iterate**: Add more tracking as you identify needs

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [GDPR Cookie Compliance](https://gdpr.eu/cookies/)
- [Analytics Best Practices](https://developers.google.com/analytics/devguides/collection)

