// src/components/FloatingContact.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';

export default function FloatingContact() {
  const pathname = usePathname();

  // Daftar halaman di mana tombol kontak TIDAK PERLU ditampilkan
  const hiddenPaths = ['/kontak', '/login', '/register'];
  
  // Jika path saat ini ada di dalam hiddenPaths, jangan render (return null)
  if (hiddenPaths.includes(pathname)) {
    return null;
  }

  return (
    <Link 
      href="/kontak" 
      className="fixed bottom-6 right-6 md:bottom-10 md:right-10 bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white p-4 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgba(22,163,74,0.3)] transition-all duration-300 z-[9990] group flex items-center justify-center animate-in slide-in-from-bottom-10 fade-in"
      title="Hubungi Admin / Koordinator Lab"
    >
      <MessageCircle className="w-6 h-6" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs transition-all duration-500 ease-in-out font-bold text-sm">
        <span className="pl-2 pr-1">Hubungi Kami</span>
      </span>
      
      <span className="absolute top-0 right-0 flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-white dark:border-slate-900"></span>
      </span>
    </Link>
  );
}