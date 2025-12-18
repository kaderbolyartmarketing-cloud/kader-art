const { NextResponse } = require('next/server')

console.log('✅ MIDDLEWARE.JS FILE LOADED')

/**
 * @param {import('next/server').NextRequest} request
 */
function middleware(request) {
  const path = request.nextUrl.pathname
  
  console.log('🚀 MIDDLEWARE CALLED:', path)
  
  if (path.startsWith('/admin')) {
    console.log('🔒 Admin route detected, checking auth...')
    
    const url = request.nextUrl.clone()
    url.pathname = '/admin/login'
    console.log('⚠️  Redirecting to login')
    return NextResponse.redirect(url)
  }
  
  return NextResponse.next()
}

module.exports = { middleware }

module.exports.config = {
  matcher: '/admin/:path*',
}
