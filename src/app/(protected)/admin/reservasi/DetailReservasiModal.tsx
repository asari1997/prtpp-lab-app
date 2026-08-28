// src/app/(protected)/admin/reservasi/DetailReservasiModal.tsx
'use client';

import { useState } from 'react';

export default function DetailReservasiModal({ item }: { item: any }) {
  const [isOpen, setIsOpen] = useState(false);

  const formatTgl = (tgl: string) => {
    if (!tgl) return '-';
    return new Date(tgl).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  // Cek apakah user adalah eksternal
  const isEksternal = item.profiles?.tipe_user?.toLowerCase().includes('eksternal') || item.profiles?.tipe_user?.toLowerCase().includes('mahasiswa');

  // Dapatkan Asal Kelris (Internal dari profil user, Eksternal dari Host pendamping)
  const asalKelris = isEksternal 
    ? (item.host?.asal_kelris || item.profiles?.asal_kelris || '-') 
    : (item.profiles?.asal_kelris || '-');

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="w-full text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline mt-2 bg-blue-50 dark:bg-blue-900/30 py-1 rounded transition-colors"
      >
        Lihat Detail
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-lg p-6 md:p-8 my-8 relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
              Detail Pengajuan Reservasi
            </h2>

            <div className="space-y-4 text-sm text-left">
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Periset</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.profiles?.nama_lengkap} ({item.profiles?.tipe_user})</span>
              </div>

              {/* Asal Kelompok Riset (Kelris) */}
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Kelompok Riset</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium flex items-center gap-1.5">
                  <span className="text-blue-600 dark:text-blue-400 font-bold">
                    {asalKelris}
                  </span>
                  {isEksternal && asalKelris !== '-' && (
                    <span className="text-[10px] text-slate-400 font-normal">(Host Kelris)</span>
                  )}
                </span>
              </div>
              
              {/* Menampilkan Host jika Periset Eksternal */}
              {isEksternal && (
                <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="text-slate-500 font-bold col-span-1">Host Pembimbing</span>
                  <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.host?.nama_lengkap || '-'}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Alat</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.katalog_alat?.nama_alat}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Lokasi Lab</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.katalog_alat?.lokasi || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Waktu Mulai</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.waktu_mulai_rencana)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Waktu Selesai</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.waktu_selesai_rencana)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Diajukan Pada</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.created_at)}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2">
                <span className="text-slate-500 font-bold">Tujuan / Detail Penggunaan Alat:</span>
                <p className="text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  {item.tujuan_riset || <span className="italic text-slate-400">Tidak ada keterangan detail yang diberikan.</span>}
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setIsOpen(false)} 
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 px-6 py-2.5 rounded-xl font-bold text-sm transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}