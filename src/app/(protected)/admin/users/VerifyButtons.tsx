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
    return <span className="text-xs font-bold text-blue-600 dark:text-blue-400 animate-pulse bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg">Memproses...</span>;
  }

  return (
    <div className="flex flex-col gap-1 items-center">
      <div className="flex gap-2">
        <button 
          onClick={() => handleVerify('Aktif')}
          className="bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
        >
          Aktifkan
        </button>
        <button 
          onClick={() => handleVerify('Ditolak')}
          className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
        >
          Tolak
        </button>
      </div>
      {error && <span className="text-[10px] text-rose-500 font-medium">{error}</span>}
    </div>
  );
}