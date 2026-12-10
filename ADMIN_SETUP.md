# Admin Backend Setup Guide

This guide will help you set up the admin backend for the Kader Boly Art website.

## Prerequisites

- Node.js 18+ installed
- A Supabase project created
- Your Supabase project URL and API keys

## 1. Environment Setup

Create a `.env.local` file in the project root with your Supabase credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url_here
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key_here   # sb_publishable_...
SUPABASE_SECRET_KEY=your_supabase_secret_key_here                         # sb_secret_... (server only)

# Admin Configuration
ADMIN_EMAIL=your_admin_email@example.com
```

## 2. Database Setup

1. Open your Supabase project dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of `supabase-schema.sql`
4. Run the SQL script to create all tables, policies, and functions

## 3. Storage Buckets

1. In Supabase Dashboard, go to Storage
2. Create two buckets:
   - `product-images` (private)
   - `content-images` (private)

## 4. Admin User Setup

1. In Supabase Dashboard, go to the SQL Editor
2. Run this query to add your admin user:

```sql
INSERT INTO admin_users (email, display_name) 
VALUES ('your_admin_email@example.com', 'Your Name');
```

## 5. Install Dependencies

```bash
npm install
```

## 6. Start Development Server

```bash
npm run dev
```

## 7. Access Admin Panel

1. Navigate to `http://localhost:3000/admin/login`
2. Enter your admin email
3. Check your email for the magic link
4. Click the magic link to access the admin dashboard

## Features

### Admin Dashboard (`/admin`)
- Overview of all admin functions
- Quick access to products, categories, content, and CSV import

### Product Management (`/admin/products`)
- View all products with images, pricing, and inventory
- Edit product details
- Manage product categories and images

### CSV Import (`/admin/import`)
- Bulk import products from CSV files
- Download template CSV
- View import results and error reports
- Supports products, variants, pricing, inventory, and categories

### Content Management (`/admin/content`)
- Manage site content blocks
- Edit hero text, about content, contact information
- Rich text editing support

### Category Management (`/admin/categories`)
- Create and manage product categories
- Assign products to categories
- View category usage statistics

## CSV Import Format

Use the provided template (`/templates/products-import-template.csv`) with these columns:

- `product_slug`: Unique URL-friendly identifier
- `product_title`: Product name
- `product_description`: Product description
- `product_status`: "draft" or "published"
- `category_slugs`: Pipe-separated category slugs (e.g., "abstracts|portraits")
- `image_urls`: Pipe-separated image URLs
- `sku`: Unique product SKU
- `option1`, `option2`, `option3`: Variant options (size, color, etc.)
- `currency`: Currency code (default: USD)
- `price`: Price in dollars (e.g., 25.00)
- `compare_at_price`: Compare at price in dollars
- `inventory_quantity`: Stock quantity

## Security Features

- Row Level Security (RLS) enabled on all tables
- Admin-only access to management functions
- Magic link authentication
- Input validation and sanitization
- Audit logging for admin actions

## Troubleshooting

### Common Issues

1. **"Admin access required" error**
   - Make sure your email is in the `admin_users` table
   - Check that you're logged in with the correct email

2. **CSV import errors**
   - Verify CSV format matches the template
   - Check that all required fields are filled
   - Ensure SKUs and product slugs are unique

3. **Image upload issues**
   - Verify storage buckets are created
   - Check storage policies are set correctly
   - Ensure images are accessible via URL

### Getting Help

If you encounter issues:
1. Check the browser console for errors
2. Check the server logs in your terminal
3. Verify your Supabase configuration
4. Ensure all database tables and policies are created correctly

## Next Steps

After setup, you can:
1. Import your existing products via CSV
2. Set up your content blocks
3. Configure categories
4. Test the admin functionality
5. Deploy to production with your production Supabase credentials
