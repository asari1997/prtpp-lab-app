// src/app/(protected)/dashboard/HostActionButtons.tsx
'use client';

import { useTransition } from 'react';
import { updatePersetujuanHost } from '../../../lib/actions/reservasi';

export default function HostActionButtons({ reservasiId }: { reservasiId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleAction = (keputusan: 'Disetujui' | 'Ditolak') => {
    if (keputusan === 'Ditolak') {
      if (!confirm("Tolak ajuan reservasi ini?")) return;
    }

    startTransition(async () => {
      const result = await updatePersetujuanHost(reservasiId, keputusan);
      if (result && !result.success) alert(result.message);
    });
  };

  return (
    <div className="flex gap-2 mt-3">
      <button
        onClick={() => handleAction('Disetujui')}
        disabled={isPending}
        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-lg transition disabled:opacity-50"
      >
        Setujui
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