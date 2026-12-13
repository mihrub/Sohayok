import { NextResponse, type NextRequest } from 'next/server'
import { areaOf, type SessionView } from '@/lib/api'
import { API_ORIGIN, PATH_HEADER } from '@/lib/config'

const isDev = process.env.NODE_ENV === 'development'

/**
 * Scripts run only with this request's nonce. Styles allow inline attributes: the UI sets
 * sizes and colours through style props, and toasts inject their stylesheet at runtime.
 */
function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}

/** Asks the API who is signed in. Any failure counts as signed out. */
async function sessionOf(request: NextRequest): Promise<SessionView | null> {
  const cookie = request.headers.get('cookie')
  if (!cookie) return null
  const headers = new Headers({ Accept: 'application/json', cookie })
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) headers.set('x-forwarded-for', forwardedFor)
  try {
    const res = await fetch(`${API_ORIGIN}/api/auth/session`, { headers, cache: 'no-store' })
    return res.ok ? ((await res.json()) as SessionView) : null
  } catch {
    return null
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = contentSecurityPolicy(nonce)

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)
  requestHeaders.set(PATH_HEADER, pathname + search)

  const area = areaOf(pathname)
  if (area) {
    const session = await sessionOf(request)
    const allowed = session?.next === 'home' && session.user.role === area
    if (!allowed && area === 'admin') {
      // The console does not exist for anyone else: render the ordinary 404 page.
      const notFound = NextResponse.rewrite(new URL('/404', request.url), { request: { headers: requestHeaders } })
      notFound.headers.set('Content-Security-Policy', csp)
      return notFound
    }
    if (!allowed) {
      const login = new URL('/login', request.url)
      login.searchParams.set('next', pathname + search)
      return NextResponse.redirect(login)
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  // Pages only: the API, build assets and public files skip the proxy.
  matcher: ['/((?!api/|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpe?g|webp|gif|ico|txt|xml|webmanifest|woff2?)$).*)'],
}
