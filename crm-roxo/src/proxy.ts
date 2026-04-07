import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseConfigured =
  supabaseUrl?.startsWith('http') && supabaseAnonKey && !supabaseAnonKey.startsWith('your_')

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Se Supabase não está configurado, deixa passar para ver o frontend
  if (!supabaseConfigured) {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseAnonKey!,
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

  // Public routes
  if (pathname.startsWith('/api/webhook') || pathname === '/api/auth/register' || pathname === '/api/debug' || pathname === '/api/contacts' || pathname === '/api/activity') {
    return supabaseResponse
  }

  // /register is always accessible (needed to complete setup even when logged in)
  if (pathname === '/register') {
    return supabaseResponse
  }

  // /login — redirect to dashboard if already logged in
  if (pathname === '/login') {
    if (user) {
      return NextResponse.redirect(new URL('/conversations', request.url))
    }
    return supabaseResponse
  }

  // Protected routes — redirect to login if not logged in
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
