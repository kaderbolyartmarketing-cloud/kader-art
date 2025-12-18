# How to Find Your Square Location ID

## What is a Location ID?

A **Location ID** is a unique identifier for each physical or virtual location in your Square account. For Quick Pay, you need this to tell Square which location should process the payments.

## Where to Find It

### Option 1: Square Developer Dashboard (Recommended)

1. Go to [Square Developer Dashboard](https://developer.squareup.com/)
2. Log in to your Square account
3. Click on **"Locations"** in the left sidebar
4. You'll see a list of your locations
5. Click on the location you want to use (or create one if you don't have any)
6. The **Location ID** is displayed at the top of the location details page
   - It looks like: `L1234567890ABCDEF` or `CBASEDEMO`
   - It's usually 10-20 characters long

### Option 2: Square Dashboard (Business Account)

1. Go to [Square Dashboard](https://squareup.com/dashboard)
2. Log in to your Square account
3. Click on **Settings** → **Locations**
4. Select your location
5. The Location ID is shown in the location details

### Option 3: Using Square API

If you have your access token, you can also fetch it via API:

```bash
curl https://connect.squareupsandbox.com/v2/locations \
  -H 'Square-Version: 2025-10-16' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

This will return a list of locations with their IDs.

## Sandbox vs Production

- **Sandbox Location ID**: Use when testing with Square's sandbox environment
- **Production Location ID**: Use when going live with real payments

**Important**: Make sure you're using the Location ID that matches your environment (sandbox location for sandbox testing, production location for production).

## Adding to Your Project

Once you have your Location ID, add it to your `.env.local` file:

```env
# Square Quick Pay Configuration
NEXT_PUBLIC_SQUARE_LOCATION_ID=L1234567890ABCDEF
SQUARE_ACCESS_TOKEN=your_access_token_here
```

**Important Notes:**
- The Location ID starts with `NEXT_PUBLIC_` because it's safe to expose to the client
- Restart your dev server after adding the environment variable
- Make sure there are no spaces or quotes around the value

## Example Location IDs

- Sandbox example: `CBASEDEMO` or `L1234567890ABCDEF`
- Production example: `L9876543210FEDCBA` (your actual location ID)

## Troubleshooting

### "Location ID not found" error
- Make sure you copied the entire Location ID (no spaces)
- Verify you're using the correct location for your environment
- Check that the location is active in Square Dashboard

### "Invalid location_id" error
- Verify the Location ID matches your access token's environment
- Sandbox access tokens must use sandbox location IDs
- Production access tokens must use production location IDs

### Still can't find it?
1. Check Square's [Locations API documentation](https://developer.squareup.com/reference/square/locations-api)
2. Contact Square Support if you don't see any locations in your account

