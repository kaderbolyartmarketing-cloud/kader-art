# E-Commerce Tracking Integration Summary

## ✅ What Was Integrated

### 1. **Product View Tracking** (`src/components/product-show.tsx`)
- Automatically tracks when a user views a product page
- Captures:
  - Product ID
  - Product name
  - Product category (from breadcrumb)
  - Product price
- Fires on component mount using `useEffect`

### 2. **Add to Cart Tracking** (`src/lib/contexts/CartContext.tsx`)
- Tracks when items are added to the cart
- Captures:
  - Product ID
  - Product name
  - Product price
  - Product quantity
  - Current cart value (total)
  - Size and material (if applicable)
- Fires automatically in the `addItem` function

### 3. **Checkout Tracking** (`src/components/shopping-cart.tsx`)
- Tracks when user initiates checkout
- Captures:
  - Cart value (total)
  - All cart items with details
- Fires when "Proceed to Checkout" button is clicked
- Stores order data in sessionStorage for purchase tracking

### 4. **Purchase Tracking** (`src/app/checkout/success/page.tsx`)
- Tracks completed purchases
- Captures:
  - Order ID (from Square or generated)
  - Order value
  - Order currency
  - All purchased items
- Fires after successful payment on the success page
- Retrieves order data from sessionStorage

## 📊 Event Types Tracked

| Event Type | When It Fires | Data Captured |
|------------|---------------|---------------|
| `product_view` | Product page loads | Product ID, name, category, price |
| `add_to_cart` | Item added to cart | Product ID, name, price, quantity, cart value |
| `checkout` | Checkout initiated | Cart value, all cart items |
| `purchase` | Payment successful | Order ID, order value, currency, items |

## 🔄 Data Flow

```
1. User views product
   → product_view event tracked

2. User clicks "Add to Cart"
   → add_to_cart event tracked
   → Item added to cart context

3. User clicks "Proceed to Checkout"
   → checkout event tracked
   → Order data stored in sessionStorage
   → Redirected to Square checkout

4. Payment completes, user returns to success page
   → purchase event tracked
   → Order data retrieved from sessionStorage
   → Data cleared from sessionStorage
```

## 🧪 Testing

To test the tracking:

1. **Product View**:
   - Visit any product page
   - Check browser console for tracking calls
   - Verify event in `analytics_events` table with `event_type = 'product_view'`

2. **Add to Cart**:
   - Click "Add to Cart" on a product
   - Verify event in `analytics_events` table with `event_type = 'add_to_cart'`
   - Check that `product_id`, `product_price`, and `cart_value` are populated

3. **Checkout**:
   - Add items to cart
   - Click "Proceed to Checkout"
   - Verify event in `analytics_events` table with `event_type = 'checkout'`
   - Check that `cart_value` and `cart_items` are populated

4. **Purchase**:
   - Complete a test purchase (or simulate)
   - Verify event in `analytics_events` table with `event_type = 'purchase'`
   - Check that `order_id`, `order_value`, and `order_currency` are populated

## 📝 Notes

- **Order ID**: If Square doesn't provide an order ID, a tracking ID is generated automatically
- **Session Storage**: Order data is stored temporarily in sessionStorage to bridge the checkout flow
- **Price Parsing**: Prices are parsed from string format (e.g., "$1,299.99") to numbers
- **Cart Value**: Cart value is calculated as the total of all items in the cart

## 🔍 Verification Queries

Check your analytics data with these SQL queries:

```sql
-- View all product views
SELECT * FROM analytics_events 
WHERE event_type = 'product_view' 
ORDER BY created_at DESC 
LIMIT 10;

-- View all add to cart events
SELECT * FROM analytics_events 
WHERE event_type = 'add_to_cart' 
ORDER BY created_at DESC 
LIMIT 10;

-- View all checkout events
SELECT * FROM analytics_events 
WHERE event_type = 'checkout' 
ORDER BY created_at DESC 
LIMIT 10;

-- View all purchases
SELECT * FROM analytics_events 
WHERE event_type = 'purchase' 
ORDER BY created_at DESC 
LIMIT 10;

-- Check purchase funnel
SELECT 
  event_type,
  COUNT(*) as count,
  SUM(order_value) FILTER (WHERE event_type = 'purchase') as total_revenue
FROM analytics_events
WHERE event_type IN ('product_view', 'add_to_cart', 'checkout', 'purchase')
GROUP BY event_type
ORDER BY 
  CASE event_type
    WHEN 'product_view' THEN 1
    WHEN 'add_to_cart' THEN 2
    WHEN 'checkout' THEN 3
    WHEN 'purchase' THEN 4
  END;
```

## 🚀 Next Steps

1. **Test the tracking** - Make sure all events are being recorded
2. **Set up aggregation** - Run the aggregation function to populate `analytics_aggregates`
3. **Connect dashboard** - Update analytics dashboard to show real e-commerce data
4. **Monitor performance** - Watch for any tracking errors in production

All e-commerce tracking is now fully integrated! 🎉

