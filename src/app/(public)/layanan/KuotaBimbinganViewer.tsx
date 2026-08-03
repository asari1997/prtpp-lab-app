// src/app/(protected)/layanan/KuotaBimbinganViewer.tsx
'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

type HostInfo = { id: string; nama: string; menteesCount: number };
type KelrisInfo = { nama: string; internalCount: number; eksternalCount: number; hosts: HostInfo[] };

interface Props {
  kelrisData: KelrisInfo[];
  kuotaData: Record<string, any>;
}

export default function KuotaBimbinganViewer({ kelrisData, kuotaData }: Props) {
  const [selectedKelris, setSelectedKelris] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const handleCekKuota = () => {
    if (selectedKelris) {
      setIsOpen(true);
    }
  };

  // Ambil data kelris yang sedang dipilih
  const activeData = kelrisData.find(k => k.nama === selectedKelris);
  
  // Kalkulasi Kuota
  let totalKuota = 0;
  let isPenuh = false;
  let kuotaObj: any = null;

  if (activeData) {
    kuotaObj = kuotaData[activeData.nama]?.kuota_jenjang;
    totalKuota = kuotaObj 
      ? Object.values(kuotaObj).reduce((sum: number, val: any) => sum + Number(val), 0) 
      : 0;
    isPenuh = totalKuota > 0 && activeData.eksternalCount >= totalKuota;
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm transition-colors max-w-2xl">
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Cek Ketersediaan Host & Kuota</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        Pilih Kelompok Riset (Kelris) untuk melihat ketersediaan peneliti pendamping dan sisa kuota bimbingan mahasiswa/eksternal.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 w-full">
        <select 
          value={selectedKelris}
          onChange={(e) => setSelectedKelris(e.target.value)}
          // PERBAIKAN: Tambahkan min-w-0, w-full, dan truncate
          className="flex-1 min-w-0 w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors truncate"
        >
          <option value="" disabled>-- Pilih Kelompok Riset --</option>
          {kelrisData.map(k => (
            <option key={k.nama} value={k.nama}>{k.nama}</option>
          ))}
        </select>
        
        <button 
          onClick={handleCekKuota}
          disabled={!selectedKelris}
          // PERBAIKAN: Tambahkan shrink-0 agar tombol tidak terhimpit
          className="shrink-0 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          Cek Detail
        </button>
      </div>

      {/* MODAL POPUP DETAIL KELRIS */}
      {isOpen && mounted && activeData && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200 border border-slate-100 dark:border-slate-800 flex flex-col max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-start">
              <div className="pr-4">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1 block">Detail Kelompok Riset</span>
                <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg leading-tight">{activeData.nama}</h3>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-rose-500 bg-white dark:bg-slate-800 rounded-full p-1.5 transition-colors shadow-sm border border-slate-200 dark:border-slate-700 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            
            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto">
              
              {/* Ringkasan Kuota */}
              <div className="flex flex-wrap gap-2 mb-6">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 px-2.5 py-1.5 rounded-lg transition-colors">
                  👨‍🔬 {activeData.internalCount} Internal
                </span>
                <span className={`text-[11px] font-bold uppercase tracking-wider border px-2.5 py-1.5 rounded-lg transition-colors ${isPenuh ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/50' : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50'}`}>
                  🎓 {activeData.eksternalCount} {totalKuota > 0 ? `/ ${totalKuota} Eksternal` : 'Eksternal'}
                </span>
                {isPenuh && (
                   <span className="text-[11px] font-black uppercase tracking-wider bg-rose-600 text-white px-2.5 py-1.5 rounded-lg shadow-sm">
                     Penuh
                   </span>
                )}
              </div>

              {/* Rincian Kuota per Jenjang (Jika Ada) */}
              {totalKuota > 0 && (
                <div className="mb-6">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Batas Kuota Eksternal:</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(kuotaObj || {}).map(([j, batas]) => (
                      Number(batas) > 0 && (
                        <span key={j} className="text-xs bg-slate-50 dark:bg-slate-800/80 font-bold text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                          {j}: <span className="text-blue-600 dark:text-blue-400 ml-1">{Number(batas)}</span>
                        </span>
                      )
                    ))}
                  </div>
                </div>
              )}

              <hr className="border-slate-100 dark:border-slate-800 mb-6" />

              {/* Daftar Host */}
              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Daftar Peneliti Pendamping (Host):</p>
                {activeData.hosts.length > 0 ? activeData.hosts.map(host => (
                  <div key={host.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800 transition-colors">
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate pr-3">{host.nama}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold bg-white dark:bg-slate-900 px-2 py-1 rounded-md shadow-sm shrink-0 border border-slate-200 dark:border-slate-700 transition-colors">
                      {host.menteesCount} bimbingan
                    </span>
                  </div>
                )) : (
                  <p className="text-xs italic text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl transition-colors text-center">Belum ada periset internal.</p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <button 
                onClick={() => setIsOpen(false)}
                className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition-colors text-sm"
              >
                Tutup Jendela
              </button>
            </div>
            
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}