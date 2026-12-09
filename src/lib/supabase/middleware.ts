import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { requireSupabasePublicConfig } from './env'

export async function updateSession(request: NextRequest) {
  console.log('🔒 MIDDLEWARE CALLED for:', request.nextUrl.pathname)
  
  let supabaseResponse = NextResponse.next({
    request,
  })

  const { url, publishableKey } = requireSupabasePublicConfig()

  const supabase = createServerClient(
    url,
    publishableKey,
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

  // IMPORTANT: Avoid writing any logic between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protect all admin routes
  if (request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname === '/admin') {
    console.log('Middleware: Checking admin access for:', request.nextUrl.pathname)
    
    // Allow access to login and callback pages without authentication
    const publicAdminPaths = ['/admin/login', '/api/auth/callback']
    const isPublicPath = publicAdminPaths.some(path => 
      request.nextUrl.pathname.startsWith(path)
    )

    if (isPublicPath) {
      console.log('Middleware: Public path, allowing access')
      return supabaseResponse
    }

    // Check if user is authenticated
    if (!user) {
      console.log('Middleware: No authenticated user, redirecting to login')
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('redirectTo', request.nextUrl.pathname)
      return NextResponse.redirect(url)
    }

    console.log('Middleware: User authenticated:', user.email)

    // Check if authenticated user is in admin_users table
    const { data: adminUser, error } = await supabase
      .from('admin_users')
      .select('id, email, role')
      .eq('email', user.email)
      .single()

    console.log('Admin user check:', { 
      email: user.email, 
      isAdmin: !!adminUser,
      error: error?.message 
    })

    if (!adminUser) {
      console.log('User is authenticated but not an admin, access denied')
      // User is authenticated but not an admin
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('error', 'not_admin')
      return NextResponse.redirect(url)
    }

    // User is authenticated and is an admin - allow access
    console.log('User is authenticated admin, allowing access')
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
  // creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely.

  return supabaseResponse
}
