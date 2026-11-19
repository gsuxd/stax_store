import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'

export async function proxy(request: NextRequest) {
  if (process.env.DEMO_MODE === 'true') {
    if (request.nextUrl.pathname.startsWith('/demo')) {
      return NextResponse.next()
    }

    return NextResponse.redirect(new URL('/demo', request.url))
  }

  if (request.nextUrl.pathname.startsWith('/demo')) {
    return NextResponse.next()
  }

  // El proxy intercepta la petición usando el runtime de Node.js
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}