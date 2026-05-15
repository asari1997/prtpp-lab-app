// src/app/(protected)/dashboard/BebasLabActionButtons.tsx
'use client';

import { useTransition } from 'react';
import { updateStatusBebasLab } from '../../../lib/actions/layanan';

interface Props {
  id: string;
  peran: 'host' | 'admin';
}

export default function BebasLabActionButtons({ id, peran }: Props) {
  const [isPending, startTransition] = useTransition();

  const handleAction = (keputusan: 'Disetujui' | 'Ditolak') => {
    if (keputusan === 'Ditolak' && !confirm("Tolak pengajuan bebas lab ini?")) return;
    
    startTransition(async () => {
      const result = await updateStatusBebasLab(id, peran, keputusan);
      if (result && !result.success) alert(result.message);
    });
  };

  return (
    <div className="flex gap-2 mt-3">
      <button
        onClick={() => handleAction('Disetujui')}
        disabled={isPending}
        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg transition disabled:opacity-50"
      >
        Setujui Bebas Lab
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