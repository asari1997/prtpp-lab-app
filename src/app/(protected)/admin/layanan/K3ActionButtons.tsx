// src/app/(protected)/admin/layanan/K3ActionButtons.tsx
'use client';

import { useState } from 'react';
import { updateStatusK3 } from '../../../../lib/actions/layanan';

export default function K3ActionButtons({ id, statusSaatIni }: { id: string, statusSaatIni: string }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleUpdate = async (statusBaru: 'Menunggu Tindakan' | 'Selesai') => {
    setIsLoading(true);
    const result = await updateStatusK3(id, statusBaru);
    
    if (!result.success) {
      alert(`Gagal memperbarui status: ${result.message}`);
    }
    setIsLoading(false);
  };

  // Jika sudah selesai, tidak perlu menampilkan tombol aksi lagi
  if (statusSaatIni === 'Selesai') {
    return (
      <div className="mt-3 text-center bg-emerald-50 text-emerald-600 font-bold py-2.5 rounded-xl text-xs border border-emerald-200">
        ✅ Insiden Telah Terselesaikan
      </div>
    );
  }

  return (
    <div className="mt-3 flex gap-2">
      {(!statusSaatIni || statusSaatIni === 'Baru') && (
        <button 
          onClick={() => handleUpdate('Menunggu Tindakan')}
          disabled={isLoading}
          className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl transition text-xs disabled:opacity-50"
        >
          {isLoading ? 'Memproses...' : 'Tindak Lanjuti'}
        </button>
      )}

      {statusSaatIni === 'Menunggu Tindakan' && (
        <button 
          onClick={() => handleUpdate('Selesai')}
          disabled={isLoading}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition text-xs disabled:opacity-50"
        >
          {isLoading ? 'Menyelesaikan...' : 'Tandai Selesai'}
        </button>
      )}
    </div>
  );
}