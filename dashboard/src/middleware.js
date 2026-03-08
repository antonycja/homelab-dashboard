import { NextResponse } from 'next/server'

export function middleware(request) {
  const { pathname } = request.nextUrl

  // Always allow login page and auth endpoints
  if (pathname === '/login' || pathname.startsWith('/api/auth') || pathname.startsWith('/api/logout')) {
    return NextResponse.next()
  }

  const session = request.cookies.get('soa-session')?.value
  const secret = process.env.SESSION_SECRET

  if (!session || !secret || session !== secret) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
