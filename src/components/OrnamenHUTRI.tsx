// src/components/OrnamenHUTRI.tsx
'use client';

import { useState } from 'react';

export default function OrnamenHUTRI() {
  // State otomatis kembali ke 'true' setiap kali halaman direfresh (seperti pengumuman)
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="w-full relative overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.1)] border-b border-slate-200 dark:border-slate-800 flex justify-center">
      
      {/* 1. DASAR BENDERA MERAH PUTIH (50% Merah, 50% Putih) */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#dc2626_50%,#f8fafc_50%)] dark:bg-[linear-gradient(to_bottom,#b91c1c_50%,#cbd5e1_50%)]"></div>
      
      {/* 2. EFEK KAIN BERKIBAR (Animasi pergerakan bayangan/cahaya) */}
      <div 
        className="absolute inset-0 opacity-80 pointer-events-none mix-blend-hard-light"
        style={{
          // Gradien bayangan dan cahaya yang berulang untuk membentuk lipatan bendera
          backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.15) 0%, rgba(255,255,255,0.15) 25%, rgba(0,0,0,0.15) 50%, rgba(255,255,255,0.15) 75%, rgba(0,0,0,0.15) 100%)',
          backgroundSize: '200px 100%',
          animation: 'kibaran-bendera 2.5s linear infinite'
        }}
      ></div>

      {/* 3. KONTEN TEKS & TOMBOL */}
      <div className="relative z-10 flex items-center justify-center px-10 py-3 md:py-4 w-full">
        
        <div className="flex flex-col items-center justify-center text-center">
          {/* Teks menggunakan drop-shadow kuat agar tetap terbaca jelas di area warna putih */}
          <span 
            className="font-black tracking-[0.1em] md:tracking-[0.2em] uppercase text-xs md:text-sm text-white"
            style={{ textShadow: '1px 1px 3px rgba(0,0,0,0.8), 0px 0px 5px rgba(0,0,0,0.6)' }}
          >
            Dirgahayu Republik Indonesia ke-81
          </span>
          <span 
            className="text-[9px] md:text-[10px] font-bold tracking-widest text-slate-100 uppercase mt-0.5"
            style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.9)' }}
          >
            Indonesia Berdaulat, Adil, dan Makmur
          </span>
        </div>

        {/* Tombol Tutup (X) */}
        <button 
          onClick={() => setIsVisible(false)}
          className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-black/20 text-white/90 hover:text-white transition-colors"
          title="Tutup Pengumuman"
        >
          <svg 
            className="w-4 h-4 md:w-5 md:h-5" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24" 
            style={{ filter: 'drop-shadow(1px 1px 2px rgba(0,0,0,0.8))' }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      {/* Definisi Keyframes untuk Animasi Kibaran */}
      <style>{`
        @keyframes kibaran-bendera {
          0% { background-position: 0px 0; }
          100% { background-position: -200px 0; }
        }
      `}</style>
    </div>
  );
}