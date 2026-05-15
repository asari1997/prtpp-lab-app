// src/app/(protected)/dashboard/PerpanjanganActionButtons.tsx
'use client';

import { useTransition } from 'react';
import { updateStatusPerpanjangan } from '../../../lib/actions/layanan';

interface Props {
  id: string;
  peran: 'host' | 'admin';
}

export default function PerpanjanganActionButtons({ id, peran }: Props) {
  const [isPending, startTransition] = useTransition();

  const handleAction = (keputusan: 'Disetujui' | 'Ditolak') => {
    if (keputusan === 'Ditolak' && !confirm("Tolak permintaan perpanjangan riset ini?")) return;
    
    startTransition(async () => {
      const result = await updateStatusPerpanjangan(id, peran, keputusan);
      if (result && !result.success) alert(result.message);
    });
  };

  return (
    <div className="flex gap-2 mt-3">
      <button
        onClick={() => handleAction('Disetujui')}
        disabled={isPending}
        className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-lg transition disabled:opacity-50"
      >
        Setujui Perpanjangan
      </button>
      <button
        onClick={() => handleAction('Ditolak')}
        disabled={isPending}
        className="flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold py-2 rounded-lg transition disabled:opacity-50"
      >
        Tolak
      </button>
    </div>
  );
}