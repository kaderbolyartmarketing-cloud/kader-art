# E-Commerce Tracking Integration

## Two parallel systems

| Layer | Role | Admin dashboard |
|--------|------|-----------------|
| **First-party** (`public/analytics.js` → `/api/analytics/track`) | Writes `analytics_events` in Supabase (after consent). | **Yes** — Traffic, Sales, and Engagement use these rows. |
| **GTM / Facebook** (`src/components/tracking-scripts.tsx`) | Browser-only: dataLayer / `fbq`. | **No** — not stored in your DB. |

Unified helpers in `src/lib/tracking/unified-commerce-tracking.ts` call **both** first-party APIs and pixel helpers for add-to-cart and checkout so ads/tags see the same user actions; **purchase** in the database is still **server-authoritative** (see below).

---

## What fires where

### Product view

- **Implementation:** `src/components/product-show.tsx` — `KaderBolyAnalytics.trackProductView` in `useEffect`.
- **Note:** Other product templates should call the same helper if they are not wrapped by `product-show`, or product-level metrics will be incomplete on those routes.

### Add to cart

- **Implementation:** `src/lib/contexts/CartContext.tsx` — `unifiedTrackAddToCart` (first-party `add_to_cart` + GTM/FB `AddToCart`).
- **DB:** `event_type = 'add_to_cart'`, with `product_*` and `cart_value` columns populated per `/api/analytics/track`.

### Checkout

- **Implementation:** `src/components/shopping-cart.tsx` (Proceed to checkout) and `src/app/checkout/page.tsx` (email step continue) — `unifiedTrackCheckout` (first-party `checkout` + `InitiateCheckout` for pixels).
- **Double events:** Cart → `/checkout` can fire checkout from the cart drawer; the checkout page may fire again after email. Treat as two stages or dedupe in analysis if needed.

### Purchase (database)

- **Source of truth:** Square **webhook** (`src/app/api/webhooks/square/route.ts`) inserts `analytics_events` with `event_type = 'purchase'` and top-level **`order_id`**, **`order_value`**, **`order_currency`**, plus `event_properties` metadata — matching `/api/analytics/track` and admin sales queries.
- **Client success page** (`src/app/checkout/success/page.tsx`) **does not** insert a Supabase purchase row. It clears `sessionStorage` keys (`pending_order_id`, etc.) and calls **`trackPurchase`** from `tracking-scripts.tsx` **only for GTM/Facebook**, so marketing platforms get a conversion without duplicating DB revenue.

### Session storage

- Checkout flow stores `checkout_*` and, after embedded payment, `pending_order_id` / `pending_order_value` / `pending_order_items` on `src/app/checkout/page.tsx` for the success page and cart clearing — **not** for writing `purchase` to Supabase.

---

## Event types (first-party)

| `event_type` | Typical source |
|----------------|----------------|
| `pageview` | `analytics.js` automatic / SPA |
| `product_view` | Product pages |
| `add_to_cart` | Cart context |
| `checkout` | Cart + checkout flow |
| `purchase` | **Webhook** (primary); could also be client `trackPurchase` if used elsewhere with consent |

Admin APIs read **`order_id`** and **`order_value`** columns on `purchase` rows — not a legacy `event_data` JSON column.

---

## Verification queries

```sql
SELECT * FROM analytics_events
WHERE event_type = 'purchase'
ORDER BY created_at DESC
LIMIT 20;
```

Confirm `order_id` and `order_value` are non-null for webhook-created rows.

---

## Related docs

- `TRACKING_PIXELS_GUIDE.md` — GTM/FB setup, admin vs pixels, aggregates cron & backfill.
- `supabase-analytics-schema.sql` — `analytics_events` columns and `aggregate_analytics_events`.
