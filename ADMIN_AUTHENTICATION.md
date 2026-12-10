# Admin Authentication & Authorization

This document explains how the admin area is protected and how authentication/authorization works.

## 🔐 Security Layers

### 1. Middleware Authentication (`middleware.ts` & `src/lib/supabase/middleware.ts`)

**What it does:**
- Intercepts ALL requests to `/admin/*` and `/api/admin/*`
- Checks if the user is authenticated via Supabase Auth
- Verifies the user exists in the `admin_users` table
- Redirects unauthorized users to `/admin/login`

**Flow:**
1. User tries to access `/admin/dashboard`
2. Middleware checks for valid auth session
3. If no session → redirect to `/admin/login`
4. If session exists, check if email is in `admin_users` table
5. If not in table → redirect to `/admin/login?error=not_admin`
6. If in table → allow access

**Public Paths (no auth required):**
- `/admin/login` - Login page
- `/api/auth/callback` - Auth callback handler

### 2. Row Level Security (RLS) Policies

**Database-level security:**
- Even if someone bypasses the middleware, they can't access data
- RLS policies check the authenticated user against `admin_users` table
- Uses `SECURITY DEFINER` functions to avoid infinite recursion

**Key Functions:**
```sql
-- Check if user is an admin
is_user_admin(user_email TEXT) → BOOLEAN

-- Check if user is a super admin
is_user_super_admin(user_email TEXT) → BOOLEAN
```

**Policies:**
- **Read**: Any authenticated admin can read all admin users
- **Insert**: Only super admins can add new admin users
- **Update**: Only super admins can update admin users
- **Delete**: Only super admins can delete other admin users (not themselves)

### 3. Role-Based Access Control

**Roles:**
- `admin` - Can view admin dashboard, manage content, products, etc.
- `super_admin` - Can do everything + manage admin users

**Enforced at:**
- Database level (RLS policies)
- UI level (buttons/features hidden based on role)
- API level (endpoints check role before processing)

## 🚀 How to Add a New Admin

### Option A: Via SQL (First admin or emergency)
```sql
INSERT INTO admin_users (email, display_name, role)
VALUES ('admin@example.com', 'Admin Name', 'super_admin')
ON CONFLICT (email) DO UPDATE 
SET role = 'super_admin', 
    display_name = EXCLUDED.display_name;
```

### Option B: Via Admin UI (Recommended)
1. Log in as a super admin
2. Go to `/admin/settings`
3. Click "Add Admin User"
4. Enter email, name, and select role
5. Click "Add User"

## 🔧 Testing Authentication

### Test 1: Unauthenticated Access
1. Open incognito window
2. Navigate to `/admin` or `/admin/dashboard`
3. **Expected:** Redirect to `/admin/login`

### Test 2: Authenticated but Not Admin
1. Log in with an email NOT in `admin_users` table
2. Try to access `/admin`
3. **Expected:** Redirect to `/admin/login?error=not_admin` with error message

### Test 3: Authenticated Admin
1. Log in with email in `admin_users` table
2. Access `/admin`
3. **Expected:** Successfully view admin dashboard

### Test 4: Role Permissions
1. Log in as regular `admin` (not super_admin)
2. Go to `/admin/settings`
3. **Expected:** Can view users but no "Add Admin User" button

## 🐛 Troubleshooting

### Issue: Can still access admin pages without login

**Cause:** Middleware not running or session exists from previous login

**Fix:**
```bash
# Clear cookies in browser DevTools
# Or sign out:
# Navigate to /api/auth/logout
```

### Issue: "Not authorized" error for valid admin

**Cause:** Email not in `admin_users` table

**Fix:**
```sql
-- Check if user exists
SELECT * FROM admin_users WHERE email = 'your-email@example.com';

-- Add if missing
INSERT INTO admin_users (email, display_name, role)
VALUES ('your-email@example.com', 'Your Name', 'admin');
```

### Issue: Infinite redirect loop

**Cause:** Middleware might be checking RLS-protected table causing recursion

**Fix:** Run migration `006_fix_rls_recursion.sql`

## 📋 Migrations Required

Make sure these migrations are run in order:

1. `supabase-schema.sql` - Initial schema with `admin_users` table
2. `004_update_admin_users.sql` - Add role, updated_at, etc.
3. `006_fix_rls_recursion.sql` - Fix RLS policies with SECURITY DEFINER functions

## 🔑 Environment Variables Required

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key   # sb_publishable_...
```

Keys come from Supabase Dashboard, Settings, API Keys. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is still read as a fallback until Supabase retires it in 2027.

## 📱 Login Flow

1. User goes to `/admin/login`
2. Enters email
3. Clicks "Send Magic Link"
4. Receives email with one-time login link
5. Clicks link → redirected to `/api/auth/callback`
6. Callback validates token and creates session
7. Redirects to `/admin` (or original requested path)
8. Middleware validates session + admin status
9. User gains access to admin area

## 🚨 Security Best Practices

1. ✅ Always use HTTPS in production
2. ✅ Keep Supabase keys secure (use environment variables)
3. ✅ Regularly audit `admin_users` table
4. ✅ Use super_admin role sparingly
5. ✅ Enable email verification in Supabase settings
6. ✅ Set session timeout in Supabase Auth settings
7. ✅ Monitor failed login attempts
8. ✅ Keep audit logs of admin actions

## 📝 Console Logs for Debugging

The middleware logs authentication checks:

```
No authenticated user, redirecting to login
User is authenticated but not an admin, access denied
User is authenticated admin, allowing access
```

Check browser console and server logs to debug auth issues.

