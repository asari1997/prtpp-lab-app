// src/lib/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  // Buat response kosong yang akan kita modifikasi
  let supabaseResponse = NextResponse.next({
    request,
  })

  // Inisiasi Supabase Client khusus untuk Middleware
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

  // 1. AMBIL DATA USER DARI SESSION (TOKEN)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // ====================================================================
  // LOGIKA PROTEKSI RUTE (ROUTE GUARDS) & ROLE-BASED ACCESS CONTROL
  // ====================================================================

  // A. Jika BELUM login, cegah akses ke halaman terproteksi
  const isProtectedRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/katalog') || pathname.startsWith('/admin-panel');
  
  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // B. Jika SUDAH login, lakukan pengecekan ekstra (Role & Status)
  if (user) {
    // Cegah user yang sudah login untuk membuka halaman login/register lagi
    if (pathname === '/login' || pathname === '/register') {
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
    }

    // Hanya periksa tabel 'profiles' jika user mengakses halaman krusial untuk menghemat performa
    if (pathname.startsWith('/admin-panel') || pathname.startsWith('/katalog')) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('role, status_akun')
            .eq('id', user.id)
            .single()

        if (profile) {
            // Proteksi Halaman Admin: Hanya untuk admin/superadmin
            if (pathname.startsWith('/admin-panel') && profile.role === 'user') {
                const url = request.nextUrl.clone()
                url.pathname = '/dashboard'
                return NextResponse.redirect(url)
            }

            // Proteksi Katalog Alat: User eksternal yang belum di-ACC Host tidak boleh booking
            if (pathname.startsWith('/katalog') && profile.status_akun === 'Menunggu Verifikasi') {
                const url = request.nextUrl.clone()
                url.pathname = '/dashboard'
                url.searchParams.set('error', 'unverified') // Kirim pesan error ke dashboard
                return NextResponse.redirect(url)
            }
        }
    }
  }

  return supabaseResponse
}