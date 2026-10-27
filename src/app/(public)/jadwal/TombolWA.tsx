// src/app/jadwal/TombolWA.tsx
'use client';

import { useState, useEffect } from 'react';
import { createClient } from '../../../lib/supabase/client';

export default function TombolWA({ 
  noHp, 
  nama, 
  customLabel 
}: { 
  noHp: string; 
  nama: string; 
  customLabel?: string; 
}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getUser();
      setIsLoggedIn(!!data.user);
    };
    checkUser();
  }, []);

  if (!noHp) return null;

  let noWaValid = noHp.replace(/[^0-9]/g, '');
  if (noWaValid.startsWith('0')) noWaValid = '62' + noWaValid.substring(1);

  const waLink = `https://wa.me/${noWaValid}?text=${encodeURIComponent(`Halo ${nama}, saya ingin menanyakan terkait reservasi alat yang Anda pesan.`)}`;

  if (!isLoggedIn) {
    return customLabel ? (
      <strong className="font-extrabold text-slate-700 dark:text-slate-300">{customLabel}</strong>
    ) : (
      <p className="mt-2 text-[10px] text-slate-400 italic">Login untuk menghubungi periset.</p>
    );
  }

  // Jika customLabel dipasang, tampilkan sebagai teks tautan interaktif
  if (customLabel) {
    return (
      <a 
        href={waLink} 
        target="_blank" 
        rel="noopener noreferrer"
        className="font-black text-blue-600 dark:text-blue-400 underline decoration-blue-300 hover:text-blue-800 dark:hover:text-blue-200 transition-colors inline-flex items-center gap-0.5"
      >
        {customLabel} 💬
      </a>
    );
  }

  return (
    <a 
      href={waLink} 
      target="_blank" 
      rel="noopener noreferrer"
      className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors inline-block"
    >
      💬 Chat via WA
    </a>
  );
}