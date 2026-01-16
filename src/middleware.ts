import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

console.log('✅ MIDDLEWARE FILE LOADED (from src/)')

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname
  
  console.log('🚀 MIDDLEWARE CALLED:', path)
  
  // Allow access to login page without authentication
  if (path === '/admin/login' || path.startsWith('/api/auth/')) {
    console.log('✅ Public admin route, allowing access')
    return NextResponse.next()
  }
  
  // Check if accessing admin routes
  if (path.startsWith('/admin')) {
    console.log('🔒 Admin route detected, checking auth...')
    
    // Check for required environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('❌ Missing Supabase environment variables in middleware')
      // Redirect to login with error message
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('error', 'config')
      url.searchParams.set('message', 'Server configuration error. Please contact the administrator.')
      return NextResponse.redirect(url)
    }
    
    // Create Supabase client
    let supabaseResponse = NextResponse.next({
      request,
    })

    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({
              request,
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    console.log('Middleware: Current user:', user?.email || 'Not authenticated')

    if (!user) {
      console.log('Middleware: No authenticated user, redirecting to login')
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('message', 'You must be logged in to access the admin area.')
      return NextResponse.redirect(url)
    }

    // Check if the authenticated user is in the admin_users table
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('id, email, role')
      .eq('email', user.email)
      .single()

    if (adminError || !adminUser) {
      console.log('Middleware: User is authenticated but NOT an admin, redirecting to login')
      console.error('Middleware: Admin check error:', adminError)
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('message', 'You do not have admin access.')
      url.searchParams.set('error', 'Unauthorized access.')
      return NextResponse.redirect(url)
    }

    console.log('Middleware: User is authenticated admin, allowing access')
    return supabaseResponse
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all admin routes including /admin itself
     * Exclude static files and Next.js internals
     */
    '/admin/:path*',
    '/admin',
  ],
}

