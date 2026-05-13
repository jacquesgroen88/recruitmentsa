import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  const isAuthRoute = pathname.startsWith('/auth')
  const isApiRoute = pathname.startsWith('/api')
  const isBillingRoute = pathname.startsWith('/billing')
  const isPublicRoute = pathname === '/' || isAuthRoute || isApiRoute || isBillingRoute

  // Unauthenticated users hitting protected routes → sign-in
  // But allow `/` to serve the public landing page
  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL('/auth/sign-in', request.url))
  }

  // Authenticated users hitting auth pages → dashboard
  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Trial / plan expiry paywall — only for authenticated dashboard routes
  const isDashboardRoute = user && !isPublicRoute
  if (isDashboardRoute) {
    // Read plan expiry from cookie (set at login / payment) for zero-latency check
    const planExpiry = request.cookies.get('plan_expires_at')?.value

    if (planExpiry) {
      const expiresAt = new Date(planExpiry)
      if (expiresAt < new Date()) {
        // Plan expired — redirect to billing unless already there
        return NextResponse.redirect(new URL('/billing', request.url))
      }
    } else {
      // No cookie — do a one-time DB check and set the cookie
      const { data: agency } = await supabase
        .from('agencies')
        .select('plan_expires_at')
        .single()

      const planExpiresAt = agency?.plan_expires_at
      if (planExpiresAt) {
        const expiresAt = new Date(planExpiresAt)
        if (expiresAt < new Date()) {
          return NextResponse.redirect(new URL('/billing', request.url))
        }
        // Cache in cookie for subsequent requests (httpOnly, sameSite strict)
        supabaseResponse.cookies.set('plan_expires_at', planExpiresAt, {
          httpOnly: true,
          sameSite: 'strict',
          path: '/',
          // Cookie expires when plan does
          expires: expiresAt,
        })
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
