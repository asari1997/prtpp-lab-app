// src/components/layout/Footer.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import ApresiasiModal from '../ApresiasiModal'; // <-- Sesuaikan jalur import ke lokasi file ApresiasiModal Anda

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [showApresiasi, setShowApresiasi] = useState(false);

  return (
    <>
      {/* Kontainer Utama Footer */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 mt-auto transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          
          {/* Seksi Kutipan - Minimalis & Memotivasi */}
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-14">
            <div className="w-8 h-1 bg-blue-500 dark:bg-blue-400 rounded-full mb-6 transition-colors"></div>
            <p className="text-lg text-slate-600 dark:text-slate-300 font-medium italic leading-relaxed transition-colors">
              "Penelitian bukan sekadar mencari jawaban, melainkan merayakan rasa ingin tahu. Selamat bereksperimen dan ciptakan inovasi hebat hari ini!"
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 mb-10">
            
            {/* Kolom 1: Identitas (Porsi lebih lebar) */}
            <div className="md:col-span-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <img src="/logo-brin.png" alt="Logo BRIN" className="h-8 w-auto grayscale hover:grayscale-0 transition-all duration-500" />
                <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
                  PRTPP<span className="text-blue-600 dark:text-blue-400">Lab</span>
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed pr-4 transition-colors">
                Sistem Informasi Laboratorium Terpadu. Mendukung tata kelola riset yang efisien untuk mewujudkan kemandirian teknologi pangan nasional.
              </p>
            </div>

            {/* Kolom 2: Navigasi */}
            <div className="md:col-span-3">
              <h3 className="text-[11px] font-black text-slate-400 dark:text-slate-500 mb-5 uppercase tracking-widest transition-colors">Tautan Bantuan</h3>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400 font-medium transition-colors">
                <li><Link href="/panduan" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Panduan Sistem</Link></li>
                <li><Link href="https://drive.google.com/file/d/1GLIKLYnBDY-pSNQGHB8aPESRwvq20_Mo/view" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">SOP Laboratorium</Link></li>
                <li><Link href="/kontak" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Dukungan Teknis</Link></li>
              </ul>
            </div>

            {/* Kolom 3: Pengembang dengan Trigger Popup */}
            <div className="md:col-span-4">
              <h3 className="text-[11px] font-black text-slate-400 dark:text-slate-500 mb-5 uppercase tracking-widest transition-colors">Dikembangkan Oleh</h3>
              <div className="flex flex-col gap-1.5 items-start">
                {/* Mengubah nama menjadi tombol teks interaktif */}
                <button 
                  onClick={() => setShowApresiasi(true)}
                  className="text-sm font-extrabold text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer text-left focus:outline-none"
                >
                  Ahmad Hasan As'ari
                </button>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors">Pusat Riset Teknologi dan Proses Pangan</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 transition-colors">Badan Riset dan Inovasi Nasional (BRIN)</p>
              </div>
            </div>

          </div>

          {/* Garis Bawah: Copyright & Status Server */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 transition-colors">
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium transition-colors">
              &copy; {currentYear} PRTPPLab. Seluruh Hak Cipta Dilindungi.
            </p>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 m-auto bg-emerald-500"></span>
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
                Sistem Identifikasi Aktif
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Render Komponen Modal Kebaikan/Apresiasi */}
      <ApresiasiModal 
        isOpen={showApresiasi} 
        onClose={() => setShowApresiasi(false)} 
      />
    </>
  );
}