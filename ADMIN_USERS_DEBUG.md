# Admin Users Debug Guide

If you're not seeing admin users in the settings page, follow these steps:

## Step 1: Check if migration was run

Run this in your Supabase SQL Editor:

```sql
-- Check if the new columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'admin_users'
ORDER BY ordinal_position;
```

**Expected columns:**
- id
- email
- display_name
- created_at
- role (NEW)
- updated_at (NEW)
- created_by (NEW)
- last_login (NEW)

If you don't see the new columns, run the migration:
`supabase/migrations/004_update_admin_users.sql`

## Step 2: Check if you have admin users

```sql
-- View all admin users
SELECT * FROM admin_users;
```

If you have no users, add one:

```sql
-- Add yourself as a super admin (replace with your email)
INSERT INTO admin_users (email, display_name, role)
VALUES ('your-email@example.com', 'Your Name', 'super_admin')
ON CONFLICT (email) DO UPDATE
SET role = 'super_admin',
    display_name = EXCLUDED.display_name;
```

## Step 3: Check RLS policies

```sql
-- View current policies
SELECT schemaname, tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'admin_users';
```

## Step 4: Test query manually

```sql
-- Test the query as an authenticated user
-- Replace 'your-email@example.com' with your actual logged-in email
SELECT *
FROM admin_users
WHERE EXISTS (
  SELECT 1 FROM admin_users au
  WHERE au.email = 'your-email@example.com'
);
```

## Step 5: Check authentication

In your browser console on `/admin/settings`, check for:
1. Console logs showing "Current authenticated user: your-email@example.com"
2. Console logs showing "Admin users query result: { adminUsers: [...], error: null }"

If you see an error, it will tell you what's wrong.

## Common Issues:

### Issue 1: "No admin users found"
- **Cause:** Migration not run or no users in table
- **Fix:** Run Step 1 and Step 2

### Issue 2: "Failed to load admin users: permission denied"
- **Cause:** Your email is not in the admin_users table
- **Fix:** Add yourself using the query in Step 2

### Issue 3: "Failed to load admin users: column does not exist"
- **Cause:** Migration not run
- **Fix:** Run the migration in Step 1

### Issue 4: Empty table but no error
- **Cause:** RLS policy blocking query
- **Fix:** Check if your logged-in email exists in admin_users table

## Quick Fix Command:

If you just want to add yourself quickly, run this (replace the email):

```sql
-- Add yourself as super admin
INSERT INTO admin_users (email, display_name, role)
VALUES ('admin@kaderbolyart.com', 'Admin User', 'super_admin')
ON CONFLICT (email) DO UPDATE
SET role = 'super_admin';
```

