// src/app/(protected)/admin/reservasi/ActionButtons.tsx
'use client';

import { useState } from 'react';
import { updateStatusReservasi } from '../../../../lib/actions/admin';
// Kita impor updateLiveTracking yang sudah dibuat di reservasi.ts sebelumnya
import { updateLiveTracking } from '../../../../lib/actions/reservasi';

interface ActionButtonsProps {
  reservasiId: string;
  statusReservasi: string;
}

export default function ActionButtons({ reservasiId, statusReservasi }: ActionButtonsProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  // Fungsi untuk Menyetujui/Menolak (Status: Menunggu Persetujuan)
  const handleAction = async (keputusan: string) => {
    if (confirm(`Apakah Anda yakin ingin me-${keputusan.toLowerCase()} reservasi ini?`)) {
      setIsProcessing(true);
      const result = await updateStatusReservasi(reservasiId, keputusan);
      
      if (!result.success) {
        alert(result.message || 'Gagal mengubah status');
      }
      setIsProcessing(false);
    }
  };

  // Fungsi untuk Menghentikan Paksa (Status: Sedang Berjalan)
  const handleSelesaikanPaksa = async () => {
    if (confirm('Hentikan instrumen? Logbook tidak akan terisi jika dihentikan paksa oleh Admin. Lanjutkan?')) {
      setIsProcessing(true);
      // Memanggil fungsi dari lib/actions/reservasi.ts dengan parameter 'selesai'
      const result = await updateLiveTracking(reservasiId, 'selesai');
      
      if (!result.success) {
        alert(result.message || 'Gagal menyelesaikan reservasi.');
      }
      setIsProcessing(false);
    }
  };

  if (isProcessing) {
    return <span className="text-[10px] font-bold text-slate-400 animate-pulse uppercase">Memproses...</span>;
  }

  // Jika Status: Sedang Berjalan -> Munculkan Tombol Hentikan Paksa
  if (statusReservasi === 'Sedang Berjalan') {
    return (
      <button 
        onClick={handleSelesaikanPaksa}
        className="w-full bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 font-bold py-1.5 rounded-lg text-xs transition-colors border border-emerald-200 dark:border-emerald-800/50 mb-2"
        title="Paksa hentikan status running instrumen ini."
      >
        Hentikan Paksa
      </button>
    );
  }

  // Jika Status: Menunggu Persetujuan -> Munculkan Tombol ACC/Tolak
  return (
    <div className="flex gap-2 w-full mb-2">
      <button 
        onClick={() => handleAction('Disetujui')}
        className="flex-1 bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 text-green-700 dark:text-green-400 font-bold py-1.5 rounded-lg text-xs transition-colors border border-green-200 dark:border-green-800/50"
      >
        Setujui
      </button>
      <button 
        onClick={() => handleAction('Ditolak')}
        className="flex-1 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 font-bold py-1.5 rounded-lg text-xs transition-colors border border-red-200 dark:border-red-800/50"
      >
        Tolak
      </button>
    </div>
  );
}