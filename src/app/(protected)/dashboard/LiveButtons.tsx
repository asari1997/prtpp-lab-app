// src/app/(protected)/dashboard/LiveButtons.tsx
'use client';

import { useTransition, useState, useEffect } from 'react';
import { updateLiveTracking } from '../../../lib/actions/reservasi';
import LogbookModal from './LogbookModal';

interface LiveButtonsProps {
  id: string;
  status: string;
  mulaiRencana: string;
  selesaiRencana: string;
  reservasiFull: any; 
}

export default function LiveButtons({ id, status, mulaiRencana, selesaiRencana, reservasiFull }: LiveButtonsProps) {
  const [isPending, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLogbook, setShowLogbook] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const handleActionMulai = () => {
    startTransition(async () => {
      await updateLiveTracking(id, 'mulai');
    });
  };

  const handleSelesaiClick = () => {
    setShowLogbook(true);
  };

  const startTime = new Date(mulaiRencana);
  const endTime = new Date(selesaiRencana);
  
  const toleranceMinutes = 15;
  const isAllowedToStart = currentTime.getTime() >= (startTime.getTime() - toleranceMinutes * 60000);
  const isPastSchedule = currentTime.getTime() > endTime.getTime();

  // =========================================================================
  // FUNGSI HELPER: Membaca status secara Universal berdasarkan Hierarki
  // Tanpa bergantung pada relasi tabel 'profiles'
  // =========================================================================
  const renderStatusPemantauan = () => {
    let bgColor = 'bg-slate-50 dark:bg-slate-800/40';
    let textColor = 'text-slate-500 dark:text-slate-400';
    let borderColor = 'border-slate-200 dark:border-slate-700';
    let icon = '⏳';
    let labelStatus = status; // Fallback
    let pesanTambahan = 'Sedang diproses oleh sistem.';

    if (status === 'Menunggu Persetujuan') {
      
      const statusHost = reservasiFull?.persetujuan_host; // 'Menunggu', 'Disetujui', 'Tidak Perlu', dll
      const statusAdmin = reservasiFull?.persetujuan_admin; // 'Menunggu', 'Disetujui', 'Tidak Perlu', dll

      // LOGIKA HIERARKI BERURUTAN (Sangat Akurat)
      if (statusHost === 'Menunggu') {
        // TAHAP 1: Jika Host masih 'Menunggu', berarti bottleneck ada di Host
        labelStatus = 'Menunggu ACC Host';
        bgColor = 'bg-amber-50 dark:bg-amber-900/20';
        textColor = 'text-amber-600 dark:text-amber-400';
        borderColor = 'border-amber-200 dark:border-amber-900/50';
        pesanTambahan = 'Silakan hubungi Host Peneliti Anda untuk konfirmasi awal.';
      } 
      else if (statusAdmin === 'Menunggu') {
        // TAHAP 2: Host sudah lolos (atau 'Tidak Perlu'), tapi Admin masih 'Menunggu'
        labelStatus = 'Menunggu ACC Admin';
        bgColor = 'bg-blue-50 dark:bg-blue-900/20';
        textColor = 'text-blue-600 dark:text-blue-400';
        borderColor = 'border-blue-200 dark:border-blue-900/50';
        pesanTambahan = 'Sedang diverifikasi final oleh pengelola laboratorium.';
      } 
      else {
        // TAHAP 3: Keduanya tidak 'Menunggu' (Harusnya status sudah 'Disetujui')
        labelStatus = 'Memproses Otomatisasi';
        pesanTambahan = 'Sistem sedang memperbarui status akhir...';
      }

    } else if (status === 'Dibatalkan' || status === 'Ditolak') {
      bgColor = 'bg-rose-50 dark:bg-rose-900/20';
      textColor = 'text-rose-600 dark:text-rose-400';
      borderColor = 'border-rose-200 dark:border-rose-900/50';
      icon = '❌';
      pesanTambahan = 'Ajuan tidak dapat dilanjutkan.';
    }

    return (
      <div className={`mt-3 border ${borderColor} ${bgColor} p-3 rounded-xl transition-colors duration-300`}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm">{icon}</span>
          <span className={`text-xs font-bold uppercase tracking-wider ${textColor}`}>
            {labelStatus}
          </span>
        </div>
        {pesanTambahan && (
          <p className={`text-[10px] pl-6 ${textColor} opacity-80 leading-tight`}>
            {pesanTambahan}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      {status !== 'Disetujui' && status !== 'Sedang Berjalan' && status !== 'Selesai' && renderStatusPemantauan()}

      {status === 'Disetujui' && (
        <div className="mt-3">
          {!isAllowedToStart ? (
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-[11px] font-bold py-3 rounded-xl text-center italic flex items-center justify-center gap-2 transition-colors duration-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              Tombol aktif {toleranceMinutes} menit sebelum jadwal
            </div>
          ) : (
            <button 
              onClick={handleActionMulai}
              disabled={isPending}
              className="w-full bg-indigo-600 dark:bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-bold py-3 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isPending ? 'Memproses...' : '▶ Mulai Gunakan Alat'}
            </button>
          )}
        </div>
      )}

      {status === 'Sedang Berjalan' && (
        <button 
          onClick={handleSelesaiClick}
          disabled={isPending}
          className="w-full mt-3 bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white text-sm font-bold py-3 rounded-xl transition-all flex justify-center items-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50 animate-pulse hover:animate-none cursor-pointer"
        >
          Selesai & Isi Logbook
        </button>
      )}

      {showLogbook && (
        <LogbookModal 
          reservasi={reservasiFull} 
          onClose={() => setShowLogbook(false)} 
        />
      )}
    </>
  );
}