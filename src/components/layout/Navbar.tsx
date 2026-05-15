// src/components/layout/Navbar.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabase/client';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  
  const [isAuthLoading, setIsAuthLoading] = useState(true); 
  
  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [supabase] = useState(() => createClient());

  const navLinks = [
    { name: 'Katalog Alat', href: '/' },
    { name: 'Cek Inventaris', href: '/inventaris' },
    { name: 'Jadwal Penggunaan', href: '/jadwal' },
    { name: 'Layanan Administrasi', href: '/layanan' },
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
  // EFEK 2: PENGECEKAN SESI (DIPERBAIKI UNTUK MULTI-TAB)
  // ==========================================
  useEffect(() => {
    let isMounted = true; 

    // 1. Jadikan satu fungsi terpusat untuk mengambil data sesi & profil
    const fetchSessionAndProfile = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        const activeUser = session?.user ?? null;
        
        if (!isMounted) return;
        setUser(activeUser);
        
        if (activeUser) {
          const { data } = await supabase.from('profiles').select('role').eq('id', activeUser.id).single();
          if (isMounted) setUserRole(data?.role || 'user');
        } else {
          if (isMounted) setUserRole(null);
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

    // 2. Eksekusi sekali saat Navbar pertama kali dirender
    fetchSessionAndProfile();

    // 3. Dengarkan perubahan sesi dari tab lain
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // Filter ketat: Hanya jalankan ulang jika benar-benar ada perubahan status login antar tab.
      // Kita mengabaikan event 'INITIAL_SESSION' agar tidak bertabrakan dengan fungsi di atas.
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
    <nav className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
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
              <span className="text-xl font-extrabold text-blue-800 tracking-tight">
                PRTPP<span className="text-blue-500">Lab</span>
              </span>
              <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                Pusat Riset Teknologi dan Proses Pangan
              </span>
            </div>
          </Link>

          {/* Hamburger (Mobile) */}
          <div className="md:hidden flex items-center">
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-gray-600 hover:text-blue-600 focus:outline-none p-2 transition"
            >
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={isMobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>

          {/* Menu Navigasi (Desktop) */}
          <div className="hidden md:flex space-x-8 items-center">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link 
                  key={link.name} 
                  href={link.href}
                  className={`text-sm font-medium transition-colors ${
                    isActive ? 'text-blue-600 font-bold' : 'text-gray-500 hover:text-blue-600'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
            
            {/* Area Akun (Login / Dropdown Profile) */}
            {isAuthLoading ? (
              <div className="w-32 h-10 bg-slate-100 animate-pulse rounded-full"></div>
            ) : user ? (
              <div className="relative" ref={dropdownRef}>
                <button 
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-4 py-2 rounded-full text-sm font-bold transition cursor-pointer"
                >
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                  Akun Saya
                  <svg className={`w-4 h-4 text-slate-500 transition-transform ${isProfileDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </button>

                {/* Isi Dropdown Desktop */}
                {isProfileDropdownOpen && (
                  <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden flex flex-col z-50">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                      <p className="text-xs text-slate-500 font-medium">Masuk sebagai</p>
                      <p className="text-sm font-bold text-slate-800 truncate">{user.email}</p>
                    </div>
                    
                    <div className="p-2 flex flex-col gap-1">
                      <Link 
                        href="/dashboard" 
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition"
                      >
                        Dasbor Peneliti
                      </Link>

                      {isAdmin && (
                        <Link 
                          href="/admin" 
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition"
                        >
                          Dasbor Admin Lab
                        </Link>
                      )}

                      {isSuperadmin && (
                        <Link 
                          href="/superadmin" 
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition"
                        >
                          Dasbor Superadmin
                        </Link>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 hover:text-red-700 cursor-pointer transition-colors"
                    >
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link 
                href="/login"
                className="bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-blue-700 transition shadow-sm"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Dropdown Menu (Mobile) */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 w-full bg-white shadow-xl border-b border-gray-100 flex flex-col p-4 z-40 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {/* Menu Utama */}
          <div className="flex flex-col mb-4">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link 
                  key={link.name} 
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`py-3 border-b border-slate-50 text-sm ${isActive ? 'text-blue-600 font-bold' : 'text-slate-600'}`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>
          
          {/* Menu Akun Mobile */}
          {isAuthLoading ? (
             <div className="mt-2 bg-slate-100 animate-pulse w-full h-12 rounded-xl"></div>
          ) : user ? (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2 mt-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Menu Akun</span>
              
              <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="text-sm font-bold text-slate-700 py-2">
                Dasbor Peneliti
              </Link>

              {isAdmin && (
                <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="text-sm font-bold text-blue-600 py-2">
                  Dasbor Admin Lab
                </Link>
              )}

              {isSuperadmin && (
                <Link href="/superadmin" onClick={() => setIsMobileMenuOpen(false)} className="text-sm font-bold text-purple-600 py-2">
                  Dasbor Superadmin
                </Link>
              )}

              <button 
                type="button" 
                onClick={handleLogout} 
                className="mt-3 bg-white border border-red-200 text-red-600 text-center px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm cursor-pointer w-full"
              >
                Keluar
              </button>
            </div>
          ) : (
            <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="mt-2 bg-blue-600 text-white text-center px-4 py-3 rounded-xl text-sm font-bold shadow-sm">
              Masuk / Daftar
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}