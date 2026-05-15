// src/app/(protected)/admin/reservasi/ActionButtons.tsx
'use client';

import { useState, useTransition } from 'react';
import { updateStatusReservasi } from '../../../../lib/actions/admin';

interface ActionButtonsProps {
  reservasiId: string;
}

export default function ActionButtons({ reservasiId }: ActionButtonsProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = (status: string) => {
    setError(null);
    startTransition(async () => {
      const result = await updateStatusReservasi(reservasiId, status);
      if (result && !result.success) {
        setError(result.message || 'Gagal memperbarui status');
      }
    });
  };

  if (isPending) {
    return (
      <div className="flex justify-center">
        <svg className="animate-spin h-5 w-5 text-blue-600" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex justify-center gap-2">
        {/* Tombol Setujui */}
        <button 
          onClick={() => handleUpdate('Disetujui')}
          className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition shadow-sm" 
          title="Setujui"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/>
          </svg>
        </button>

        {/* Tombol Tolak */}
        <button 
          onClick={() => handleUpdate('Ditolak')}
          className="bg-red-50 text-red-600 hover:bg-red-100 p-2 rounded-lg transition border border-red-100" 
          title="Tolak"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
      {error && <p className="text-[10px] text-red-500 font-bold">{error}</p>}
    </div>
  );
}