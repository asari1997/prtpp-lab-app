// src/app/(protected)/admin/users/VerifyButtons.tsx
'use client';

import { useTransition, useState } from 'react';
import { verifikasiAkun } from '../../../../lib/actions/admin';

export default function VerifyButtons({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleVerify = (status: string) => {
    setError(null);
    startTransition(async () => {
      const result = await verifikasiAkun(userId, status);
      if (result && !result.success) {
        setError(result.message || 'Gagal memverifikasi');
      }
    });
  };

  if (isPending) {
    return <span className="text-xs font-bold text-blue-600 animate-pulse">Memproses...</span>;
  }

  return (
    <div className="flex flex-col gap-1 items-center">
      <div className="flex gap-2">
        <button 
          onClick={() => handleVerify('Aktif')}
          className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1.5 rounded-lg text-xs font-bold transition"
        >
          Aktifkan
        </button>
        <button 
          onClick={() => handleVerify('Ditolak')}
          className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold transition"
        >
          Tolak
        </button>
      </div>
      {error && <span className="text-[10px] text-red-500">{error}</span>}
    </div>
  );
}