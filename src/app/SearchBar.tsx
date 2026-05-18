// src/app/SearchBar.tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Mengambil query dari URL jika halaman di-refresh
  const [query, setQuery] = useState(searchParams.get('q') || '');

  // Efek Debounce 400ms
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query) {
        // Tambahkan { scroll: false } di sini
        router.push(`/?q=${encodeURIComponent(query)}`, { scroll: false }); 
      } else {
        router.push(`/`, { scroll: false });
      }
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [query, router]);

  return (
    <div className="relative flex-1">
      <input 
        type="text" 
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari alat (Oven, Refraktometer...)" 
        className="w-full pl-12 pr-4 py-3 rounded-xl md:rounded-full border-0 text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-600 outline-none shadow-inner text-base transition-colors duration-300"
      />
      <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-4 top-3.5 transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
      </svg>
    </div>
  );
}