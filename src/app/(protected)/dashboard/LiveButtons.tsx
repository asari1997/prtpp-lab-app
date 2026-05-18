// src/app/(protected)/dashboard/LiveButtons.tsx
'use client';

import { useTransition, useState, useEffect } from 'react';
import { updateLiveTracking } from '../../../lib/actions/reservasi';
import LogbookModal from './LogbookModal'; // Import komponen modal

interface LiveButtonsProps {
  id: string;
  status: string;
  mulaiRencana: string;
  selesaiRencana: string;
  reservasiFull: any; // Tambahkan prop ini untuk mengirim data ke modal
}

export default function LiveButtons({ id, status, mulaiRencana, selesaiRencana, reservasiFull }: LiveButtonsProps) {
  const [isPending, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLogbook, setShowLogbook] = useState(false); // State untuk mengontrol visibilitas modal

  // Update waktu setiap menit untuk mengecek status tombol secara real-time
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
    // Membuka modal alih-alih langsung menyimpan ke database
    setShowLogbook(true);
  };

  const startTime = new Date(mulaiRencana);
  const endTime = new Date(selesaiRencana);
  
  // Berikan toleransi 15 menit sebelum jadwal dimulai
  const toleranceMinutes = 15;
  const isAllowedToStart = currentTime.getTime() >= (startTime.getTime() - toleranceMinutes * 60000);
  const isPastSchedule = currentTime.getTime() > endTime.getTime();

  return (
    <>
      {status === 'Disetujui' && (
        <div className="mt-3">
          {!isAllowedToStart ? (
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-[11px] font-bold py-2.5 rounded-xl text-center italic transition-colors duration-300">
              Tombol aktif {toleranceMinutes} menit sebelum jadwal
            </div>
          ) : (
            <button 
              onClick={handleActionMulai}
              disabled={isPending}
              className="w-full bg-indigo-600 dark:bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-bold py-2.5 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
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
          className="w-full mt-3 bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white text-sm font-bold py-2.5 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 animate-pulse hover:animate-none cursor-pointer"
        >
          Imbangi Langkah Akhir: Selesai & Isi Logbook
        </button>
      )}

      {/* Render komponen modal jika state showLogbook bernilai true */}
      {showLogbook && (
        <LogbookModal 
          reservasi={reservasiFull} 
          onClose={() => setShowLogbook(false)} 
        />
      )}
    </>
  );
}