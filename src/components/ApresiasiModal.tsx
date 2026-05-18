// src/components/ApresiasiModal.tsx
'use client';

import { X, Heart, Coffee, ExternalLink } from 'lucide-react';

interface ApresiasiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ApresiasiModal({ isOpen, onClose }: ApresiasiModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 transition-all duration-300">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200 transition-colors">
        
        {/* Tombol Close */}
        <div className="flex justify-end mb-2">
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten Utama */}
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-rose-50 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400 rounded-full flex items-center justify-center mx-auto text-2xl animate-pulse">
            <Heart className="w-8 h-8 fill-current" />
          </div>
          
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 transition-colors">Dukung Pengembangan Sistem</h3>
            <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">PRTPP Lab Automation Project</p>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed transition-colors">
            Jika aplikasi ini membantu mempercepat riset atau mempermudah pekerjaan administrasi Anda, pertimbangkan untuk memberikan apresiasi atau mendukung biaya operasional pengembangan sistem di sini.
          </p>

          <div className="pt-4 flex flex-col gap-3">
            {/* OPSI 1: Tautan Saweria */}
            <a 
              href="https://saweria.co/hasancode97" // <-- Ganti dengan URL Saweria Anda
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-5 py-4 bg-amber-500 hover:bg-amber-600 text-white font-black text-sm rounded-2xl shadow-md transition-all group"
            >
              <div className="flex items-center gap-3">
                <Coffee className="w-5 h-5" />
                <span>Dukung via Saweria (Gopay/OVO/Dana)</span>
              </div>
              <ExternalLink className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 transition-transform" />
            </a>

            {/* OPSI 2: Tautan QRIS Shopee / Alternatif */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2 transition-colors duration-300">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">QRIS Shopee</span>
              {/* Jika ada gambar QRIS statis, letakkan di folder public/images/qris.png */}
              <img 
                src="https://i.ibb.co.com/BK66nVNM/IMG-20260516-205041-669.jpg" // <-- Ganti dengan file QRIS Anda
                alt="QRIS Shopee" 
                className="w-36 h-36 border border-slate-200 dark:border-slate-700 p-1.5 bg-white rounded-xl"
              />
              <span className="text-[10px] text-slate-400 italic">Pindai langsung menggunakan aplikasi e-wallet Anda</span>
            </div>
          </div>
          
          <p className="text-[10px] text-slate-400 dark:text-slate-500 pt-2 transition-colors">
            Terima kasih banyak atas apresiasi Anda. Selamat bereksperimen!
          </p>
        </div>

      </div>
    </div>
  );
}