// src/middleware.ts
import { type NextRequest } from 'next/server'

// UBAH BARIS INI: Gunakan ./ bukan @/
import { updateSession } from './lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

// Tentukan rute mana saja yang akan dipantau oleh satpam middleware ini
export const config = {
  matcher: [
    /*
     * Match semua request path KECUALI untuk:
     * - _next/static (file statis)
     * - _next/image (optimasi gambar)
     * - favicon.ico (ikon browser)
     * - gambar/file dengan ekstensi (svg, png, jpg, dll)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}