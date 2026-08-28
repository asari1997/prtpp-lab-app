// src/components/layout/Navbar.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabase/client';
import ThemeToggle from '../ThemeToggle';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [pendingAdminCount, setPendingAdminCount] = useState(0);
  
  const [isAuthLoading, setIsAuthLoading] = useState(true); 
  
  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [supabase] = useState(() => createClient());

  const navLinks = [
    { name: 'Katalog Alat', href: '/' },
    { name: 'Cek Inventaris', href: '/inventaris' },
    { name: 'Jadwal Penggunaan', href: '/jadwal' },
    { name: 'Pusat Informasi', href: '/layanan' },
  ];

  // ==========================================
  // EFEK 1: DETEKSI KLIK DI LUAR DROPDOWN
  // ==========================================
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // ==========================================
  // EFEK 2: MENCEGAH SCROLL BODY SAAT MENU MOBILE TERBUKA (iOS Safari)
  // ==========================================
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // ==========================================
  // EFEK 3: PENGECEKAN SESI & HITUNG NOTIFIKASI
  // ==========================================
  useEffect(() => {
    let isMounted = true; 

    const fetchSessionAndProfile = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        const activeUser = session?.user ?? null;
        
        if (!isMounted) return;
        setUser(activeUser);
        
        if (activeUser) {
          const { data } = await supabase.from('profiles').select('role').eq('id', activeUser.id).single();
          const role = data?.role || 'user';
          if (isMounted) setUserRole(role);

          if (role === 'admin' || role === 'superadmin') {
            const [
              { count: alat },
              { count: inv },
              { count: usr },
              { count: k3 },
              { count: lembur },
              { count: perp },
              { count: bebas }
            ] = await Promise.all([
              supabase
                .from('jadwal_reservasi')
                .select('*', { count: 'exact', head: true })
                .eq('status_reservasi', 'Menunggu Persetujuan')
                .eq('persetujuan_admin', 'Menunggu')
                .in('persetujuan_host', ['Disetujui', 'Tidak Perlu']),
              supabase
                .from('pengajuan_inventaris')
                .select('*, katalog_inventaris!inner(kategori_kepemilikan)', { count: 'exact', head: true })
                .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
                .eq('persetujuan_pemilik', 'Menunggu')
                .neq('status_pengajuan', 'Batal'),
              supabase
                .from('profiles')
                .select('*', { count: 'exact', head: true })
                .eq('status_akun', 'Menunggu Verifikasi Admin'),
              supabase
                .from('laporan_k3')
                .select('*', { count: 'exact', head: true })
                .or('status_laporan.is.null,status_laporan.eq.Baru,status_laporan.eq.Menunggu Tindakan'),
              supabase
                .from('pengajuan_lembur')
                .select('*', { count: 'exact', head: true })
                .eq('persetujuan_admin', 'Menunggu')
                .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
                .neq('status_pengajuan', 'Batal'),
              supabase
                .from('pengajuan_perpanjangan')
                .select('*', { count: 'exact', head: true })
                .eq('persetujuan_admin', 'Menunggu')
                .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
                .neq('status_pengajuan', 'Batal'),
              supabase
                .from('pengajuan_bebas_lab')
                .select('*', { count: 'exact', head: true })
                .eq('persetujuan_admin', 'Menunggu')
                .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
                .neq('status_pengajuan', 'Batal')
            ]);

            const totalPending = (alat || 0) + (inv || 0) + (usr || 0) + (k3 || 0) + (lembur || 0) + (perp || 0) + (bebas || 0);
            if (isMounted) setPendingAdminCount(totalPending);
          }
        } else {
          if (isMounted) {
            setUserRole(null);
            setPendingAdminCount(0);
          }
        }
      } catch (error) {
        console.error("Gagal memuat sesi:", error);
        if (isMounted) {
          setUser(null);
          setUserRole(null);
        }
      } finally {
        if (isMounted) setIsAuthLoading(false);
      }
    };

    fetchSessionAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        if (isMounted) fetchSessionAndProfile();
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleLogout = () => {
    setIsProfileDropdownOpen(false);
    setIsMobileMenuOpen(false);
    window.location.href = '/logout'; 
  };

  const isAdmin = userRole === 'admin' || userRole === 'superadmin';
  const isSuperadmin = userRole === 'superadmin';

  return (
    <nav className="bg-white dark:bg-slate-950 shadow-sm border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <img 
              src="/logo-brin.png" 
              alt="Logo BRIN PRTPP" 
              className="h-10 w-auto object-contain"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-xl font-extrabold text-blue-800 dark:text-blue-500 tracking-tight transition-colors">
                ORPPLab<span className="text-blue-500 dark:text-blue-400">GK</span>
              </span>
              <span className="text-[10px] text-gray-500 dark:text-slate-400 font-semibold uppercase tracking-wider transition-colors">
                Laboratorium Proses Pangan Gunungkidul
              </span>
            </div>
          </Link>

          {/* AREA MOBILE: Theme Toggle & Hamburger */}
          <div className="md:hidden flex items-center gap-2 relative z-50">
            <ThemeToggle />
            
            <button 
              type="button"
              aria-label="Menu Utama"
              aria-expanded={isMobileMenuOpen}
              // Tangani onClick dan onTouchEnd sekaligus agar instan merespons di iOS 15
              onClick={(e) => {
                e.stopPropagation();
                setIsMobileMenuOpen((prev) => !prev);
              }}
              onTouchEnd={(e) => {
                e.preventDefault(); // Cegah delay 300ms dan phantom click di iOS 15
                setIsMobileMenuOpen((prev) => !prev);
              }}
              className="relative p-2.5 rounded-xl text-gray-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none cursor-pointer select-none active:bg-slate-100 dark:active:bg-slate-900 transition-colors"
              style={{ 
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation'
              }}
            >
              {/* Titik Notifikasi Merah Mobile */}
              {pendingAdminCount > 0 && isAdmin && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border border-white dark:border-slate-950 pointer-events-none" />
              )}

              {/* SVG WAJIB DIBERI style pointerEvents: 'none' AGAR TARGET KLIK HANYA KE BUTTON */}
              <svg 
                className="w-6 h-6 pointer-events-none" 
                style={{ pointerEvents: 'none' }}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth="2.5" 
                  d={isMobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} 
                />
              </svg>
            </button>
          </div>

          {/* Menu Navigasi (Desktop) */}
          <div className="hidden md:flex space-x-6 lg:space-x-8 items-center">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link 
                  key={link.name} 
                  href={link.href}
                  className={`text-sm font-medium transition-colors ${
                    isActive 
                      ? 'text-blue-600 dark:text-blue-400 font-bold' 
                      : 'text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-300'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
            
            {/* TOMBOL TEMA & PROFIL DESKTOP */}
            <div className="border-l border-slate-200 dark:border-slate-700 pl-6 lg:pl-8 ml-2 flex items-center gap-4">
              <ThemeToggle />
              
              {isAuthLoading ? (
                <div className="w-32 h-10 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-full"></div>
              ) : user ? (
                <div className="relative" ref={dropdownRef}>
                  <button 
                    type="button"
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    className="relative flex items-center gap-2 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-full text-sm font-bold transition-colors cursor-pointer"
                  >
                    {pendingAdminCount > 0 && isAdmin && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-white dark:border-slate-900"></span>
                    )}

                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs">
                      {user.email?.charAt(0).toUpperCase()}
                    </div>
                    Akun Saya
                    <svg className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform ${isProfileDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>

                  {/* Isi Dropdown Desktop */}
                  {isProfileDropdownOpen && (
                    <div className="absolute right-0 mt-3 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col z-50">
                      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Masuk sebagai</p>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{user.email}</p>
                      </div>
                      
                      <div className="p-2 flex flex-col gap-1">
                        <Link 
                          href="/dashboard" 
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                        >
                          Dasbor Periset
                        </Link>

                        {isAdmin && (
                          <Link 
                            href="/admin" 
                            onClick={() => setIsProfileDropdownOpen(false)}
                            className="flex justify-between items-center px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                          >
                            <span>Dasbor Admin Lab</span>
                            {pendingAdminCount > 0 && (
                              <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                                {pendingAdminCount}
                              </span>
                            )}
                          </Link>
                        )}

                        {isSuperadmin && (
                          <Link 
                            href="/superadmin" 
                            onClick={() => setIsProfileDropdownOpen(false)}
                            className="px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                          >
                            Dasbor Superadmin
                          </Link>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2.5 text-sm font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer transition-colors border-t border-slate-100 dark:border-slate-800"
                      >
                        Keluar
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link 
                  href="/login"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full text-sm font-bold transition shadow-sm"
                >
                  Masuk / Daftar
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MENU DRAWER MOBILE */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-[100]">
          {/* Backdrop dengan warna solid transparan (tanpa blur berlebih agar tidak crash di RAM iPhone lawas) */}
          <div 
            onClick={() => setIsMobileMenuOpen(false)}
            onTouchEnd={(e) => {
              e.preventDefault();
              setIsMobileMenuOpen(false);
            }}
            className="fixed inset-0 top-16 bg-black/60 cursor-pointer"
          />

          {/* Konten Menu */}
          <div 
            className="relative bg-white dark:bg-slate-950 shadow-2xl border-b border-gray-100 dark:border-slate-800 flex flex-col p-5 z-[101] max-h-[calc(100vh-4.5rem)] overflow-y-auto"
            style={{ 
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y'
            }}
          >
            <div className="flex flex-col mb-4">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link 
                    key={link.name} 
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`py-3 border-b border-slate-50 dark:border-slate-900 text-sm font-semibold transition-colors cursor-pointer select-none touch-manipulation ${
                      isActive ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>
            
            {isAuthLoading ? (
              <div className="mt-2 bg-slate-100 dark:bg-slate-800 animate-pulse w-full h-12 rounded-xl"></div>
            ) : user ? (
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-2 mt-2 transition-colors">
                <span className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  Menu Akun ({user.email})
                </span>
                
                <Link 
                  href="/dashboard" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className="text-sm font-bold text-slate-700 dark:text-slate-200 py-2 hover:text-blue-500 transition-colors cursor-pointer select-none touch-manipulation"
                >
                  🔬 Dasbor Periset
                </Link>

                {isAdmin && (
                  <Link 
                    href="/admin" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="flex justify-between items-center text-sm font-bold text-blue-600 dark:text-blue-400 py-2 hover:text-blue-500 transition-colors cursor-pointer select-none touch-manipulation"
                  >
                    <span>🛡️ Dasbor Admin Lab</span>
                    {pendingAdminCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {pendingAdminCount} Baru
                      </span>
                    )}
                  </Link>
                )}

                {isSuperadmin && (
                  <Link 
                    href="/superadmin" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="text-sm font-bold text-purple-600 dark:text-purple-400 py-2 hover:text-purple-500 transition-colors cursor-pointer select-none touch-manipulation"
                  >
                    ⚡ Dasbor Superadmin
                  </Link>
                )}

                <button 
                  type="button" 
                  onClick={handleLogout} 
                  className="mt-3 bg-white dark:bg-slate-950 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-center px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors w-full cursor-pointer select-none touch-manipulation"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <Link 
                href="/login" 
                onClick={() => setIsMobileMenuOpen(false)} 
                className="mt-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-center px-4 py-3 rounded-xl text-sm font-extrabold shadow-sm transition cursor-pointer select-none touch-manipulation"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}