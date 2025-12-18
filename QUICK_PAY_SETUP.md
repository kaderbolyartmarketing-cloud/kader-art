# Square Quick Pay Integration - Quick Setup

## ✅ What's Been Updated

The checkout system has been updated to use Square's **Quick Pay Checkout API** instead of the full Checkout API. This simplifies the integration and is perfect for simple e-commerce flows.

## 🔧 Environment Variables Required

Add these to your `.env.local` file:

```env
# Square Quick Pay Configuration
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_location_id_here
SQUARE_ACCESS_TOKEN=your_access_token_here

# Optional: Set environment explicitly
# SQUARE_ENVIRONMENT=sandbox  # or 'production'
```

**Note**: 
- `SQUARE_ACCESS_TOKEN` must be kept secret (server-side only)
- `NEXT_PUBLIC_SQUARE_LOCATION_ID` is safe to expose (public)

## 📝 How It Works

1. **User clicks "Proceed to Checkout"** in the cart
2. **Cart total is calculated** from all items
3. **API creates Quick Pay link** with:
   - Total amount (in cents)
   - Descriptive name from cart items
   - Your Square location ID
4. **Square creates a DRAFT order** automatically
5. **User redirected to Square checkout page**
6. **After payment**, order state changes to OPEN
7. **User redirected to success page**

## 🧪 Testing

### 1. Get Your Square Sandbox Credentials

1. Go to [Square Developer Dashboard](https://developer.squareup.com/)
2. Create/select a sandbox application
3. Get your **Access Token** (Application → Credentials)
4. Get your **Location ID** (Locations → Select location)

### 2. Set Up Environment Variables

```bash
# .env.local
NEXT_PUBLIC_SQUARE_LOCATION_ID=L1234567890ABCDEF
SQUARE_ACCESS_TOKEN=EAAAxxxxxxxxxxxxxxxxxxxxx
```

### 3. Test the Flow

1. Start your dev server: `npm run dev`
2. Add items to cart
3. Click "Proceed to Checkout"
4. You should be redirected to Square's sandbox checkout page
5. Use test card: `4111 1111 1111 1111` (any future expiry, any CVV)
6. Complete payment
7. You'll be redirected to `/checkout/success`

### 4. Verify in Square Dashboard

1. Go to Square Dashboard → Orders
2. You should see a new order (initially DRAFT, then OPEN after payment)
3. Check the order details match your cart

## 🔍 API Endpoint

**POST** `/api/checkout`

**Request:**
```json
{
  "cartItems": [
    {
      "id": "product-1",
      "name": "Beautiful Painting",
      "price": 299.99,
      "quantity": 1,
      "size": "24x36",
      "material": "Oil on Canvas"
    }
  ]
}
```

**Response:**
```json
{
  "checkoutUrl": "https://sandbox.square.link/u/xxxxx",
  "orderId": "C0DMgui6YFmgyURVSRtxr4EShheZY",
  "paymentLinkId": "FWT463MU2JIG7S3D"
}
```

## 🚀 Production Setup

When ready for production:

1. **Get production credentials** from Square Dashboard
2. **Update environment variables:**
   ```env
   SQUARE_ENVIRONMENT=production
   NEXT_PUBLIC_SQUARE_LOCATION_ID=your_production_location_id
   SQUARE_ACCESS_TOKEN=your_production_access_token
   ```
3. **Test thoroughly** with small amounts first
4. **Set up webhooks** (optional) to track order updates

## 📚 Key Differences from Full Checkout

| Feature | Quick Pay | Full Checkout |
|---------|-----------|--------------|
| Setup Complexity | Simple | More complex |
| Customization | Limited | Full control |
| Order Creation | Automatic | Manual |
| Line Items | Single total | Individual items |
| Best For | Simple stores | Complex needs |

## ⚠️ Important Notes

1. **Each payment link can only be used once** - Square creates a new link for each checkout
2. **Order state**: Starts as DRAFT, changes to OPEN after payment
3. **Idempotency**: Each request uses a unique idempotency key to prevent duplicates
4. **Amount format**: Prices are converted to cents (e.g., $29.99 → 2999)

## 🐛 Troubleshooting

### Error: "Payment system not configured"
- Check `.env.local` has both `SQUARE_ACCESS_TOKEN` and `NEXT_PUBLIC_SQUARE_LOCATION_ID`
- Restart dev server after adding env vars

### Error: "Invalid location_id"
- Verify Location ID in Square Dashboard
- Ensure you're using sandbox location ID for sandbox testing

### Error: "Invalid access token"
- Check token matches your environment (sandbox vs production)
- Regenerate token if needed

### Payment link doesn't work
- Each link is single-use only
- Check order status in Square Dashboard
- Verify link hasn't expired

## 📖 Documentation

- [Square Quick Pay Guide](https://developer.squareup.com/docs/online-checkout-api/quick-pay)
- [Square Online Checkout API](https://developer.squareup.com/reference/square/online-checkout-api)
- [Square Test Cards](https://developer.squareup.com/docs/testing/test-values)

