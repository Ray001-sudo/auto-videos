import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl
    const token = req.nextauth.token

    // Redirect authenticated users away from auth page
    if (pathname === '/auth' && token) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }

    // Agency-only routes
    if (pathname.startsWith('/dashboard/api') && token?.plan !== 'agency') {
      return NextResponse.redirect(new URL('/dashboard/billing?upgrade=agency', req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl
        // Dashboard requires authentication
        if (pathname.startsWith('/dashboard')) {
          return !!token
        }
        // All other routes are public
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/auth',
  ],
}
