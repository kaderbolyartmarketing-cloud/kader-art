# Square Payment Integration Setup

This project includes a complete shopping cart system with Square Quick Pay Checkout integration.

## Features

- ✅ Shopping cart with add/remove/update functionality
- ✅ Cart icon with item count badge in header
- ✅ Slide-out cart panel with smooth animations
- ✅ Square Quick Pay Checkout API integration
- ✅ Mobile-responsive design
- ✅ TypeScript support
- ✅ Success page after checkout

## Square Setup

### 1. Create Square Developer Account

1. Go to [Square Developer Dashboard](https://developer.squareup.com/)
2. Sign up or log in to your Square account
3. Create a new application

### 2. Get Your Credentials

From your Square Developer Dashboard, you'll need:

- **Location ID** (public) - Found in Locations section
- **Access Token** (secret) - Found in Application settings

**Note**: Quick Pay doesn't require an Application ID, only the Access Token and Location ID.

### 3. Environment Variables

Create a `.env.local` file in your project root with:

```env
# Square Payment Configuration
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_square_location_id_here
SQUARE_ACCESS_TOKEN=your_square_access_token_here

# Optional: Explicitly set environment (defaults to sandbox if not set)
# SQUARE_ENVIRONMENT=sandbox  # or 'production'
```

**Important**: 
- `SQUARE_ACCESS_TOKEN` should be kept secret and never exposed to the client
- `NEXT_PUBLIC_SQUARE_LOCATION_ID` is safe to expose (it's public)

### 4. Test the Integration

1. Use Square's sandbox environment for testing (default)
2. Test with Square's test card numbers
3. Switch to production when ready to go live by setting `SQUARE_ENVIRONMENT=production`

## Usage

### Adding Items to Cart

```tsx
import { useAddToCart } from '../lib/hooks/useAddToCart';

function ProductPage() {
  const { addToCart } = useAddToCart();
  
  const handleAddToCart = () => {
    addToCart({
      id: 'product-1',
      name: 'Beautiful Painting',
      price: 299.99,
      image: '/images/painting.jpg',
      size: '24x36',
      material: 'Oil on Canvas'
    });
  };
  
  return (
    <button onClick={handleAddToCart}>
      Add to Cart
    </button>
  );
}
```

### Using the AddToCartButton Component

```tsx
import AddToCartButton from '../components/add-to-cart-button';

function ProductCard({ product }) {
  return (
    <div>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
      <AddToCartButton 
        item={{
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          size: product.size,
          material: product.material
        }}
        size="lg"
        variant="primary"
      />
    </div>
  );
}
```

## File Structure

```
src/
├── lib/
│   ├── contexts/
│   │   └── CartContext.tsx          # Cart state management
│   ├── hooks/
│   │   └── useAddToCart.ts          # Hook for adding items
│   ├── square/
│   │   └── checkout.ts              # Square API integration
│   └── types/
│       └── cart.ts                  # TypeScript types
├── components/
│   ├── shopping-cart.tsx            # Cart panel component
│   ├── add-to-cart-button.tsx      # Reusable add to cart button
│   └── header.tsx                   # Updated with cart icon
├── app/
│   ├── api/
│   │   └── checkout/
│   │       └── route.ts             # Square checkout API endpoint
│   └── checkout/
│       └── success/
│           └── page.tsx             # Success page after checkout
```

## Square Quick Pay Checkout Flow

1. User adds items to cart
2. User clicks "Proceed to Checkout"
3. Cart data is sent to `/api/checkout`
4. API calculates total and creates a Quick Pay payment link
5. Square creates a DRAFT order and returns a payment link URL
6. User is redirected to Square's hosted checkout page
7. After payment, Square updates the order to OPEN state
8. User is redirected to success page (you can configure this in Square dashboard)

### How Quick Pay Works

Quick Pay is a simplified checkout method that:
- Creates a single payment link for the total cart amount
- Automatically creates a Square Order (initially in DRAFT state)
- Provides a hosted checkout page URL
- Updates the order to OPEN state after successful payment
- Each payment link can only be used once

## Customization

### Styling
All cart styles are in `src/app/globals.css` under the "Shopping Cart Styles" section.

### Square Configuration
Modify `src/lib/square/checkout.ts` to adjust:
- Payment link name/description (currently uses cart item names)
- Currency (currently USD)
- Environment (sandbox vs production)

**Note**: Quick Pay has limited customization compared to full Square Checkout. For more control, consider upgrading to the full Checkout API.

## Testing

### Test Card Numbers (Sandbox)
- **Visa**: 4111 1111 1111 1111
- **Mastercard**: 5555 5555 5555 4444
- **American Express**: 3782 822463 10005

### Test Scenarios
1. Add single item to cart
2. Add multiple items with different quantities
3. Update quantities in cart
4. Remove items from cart
5. Complete checkout flow
6. Test mobile responsiveness

## Security Notes

- Never expose your Square Access Token in client-side code
- Use environment variables for all sensitive data
- Test thoroughly in sandbox before going live
- Monitor Square webhooks for payment confirmations

## API Reference

### Quick Pay Request Format

```typescript
{
  idempotency_key: string;
  quick_pay: {
    name: string;              // Payment description
    price_money: {
      amount: number;          // Amount in cents
      currency: string;        // e.g., "USD"
    };
    location_id: string;
  };
}
```

### Quick Pay Response Format

```typescript
{
  payment_link: {
    id: string;
    version: number;
    description: string;
    order_id: string;
    url: string;              // Checkout page URL
    created_at: string;
  };
  related_resources: {
    orders: Array<{
      id: string;
      state: "DRAFT" | "OPEN" | "COMPLETED";
      total_money: {
        amount: number;
        currency: string;
      };
      // ... other order fields
    }>;
  };
}
```

## Troubleshooting

### Common Issues

1. **"Payment system not configured" error**
   - Check that `SQUARE_ACCESS_TOKEN` and `NEXT_PUBLIC_SQUARE_LOCATION_ID` are set in `.env.local`
   - Restart your dev server after adding environment variables

2. **"Invalid location_id" error**
   - Verify your Location ID in Square Dashboard → Locations
   - Ensure you're using the correct location for your environment (sandbox vs production)

3. **"Invalid access token" error**
   - Check that your access token matches your environment (sandbox token for sandbox, production token for production)
   - Regenerate your access token if needed

4. **Payment link not working**
   - Each payment link can only be used once
   - Check that the order state in Square Dashboard
   - Verify the payment link hasn't expired

## Support

- [Square Developer Documentation](https://developer.squareup.com/docs)
- [Square Online Checkout API Reference](https://developer.squareup.com/reference/square/online-checkout-api)
- [Quick Pay Guide](https://developer.squareup.com/docs/online-checkout-api/quick-pay)
- [Square Support](https://squareup.com/help)
