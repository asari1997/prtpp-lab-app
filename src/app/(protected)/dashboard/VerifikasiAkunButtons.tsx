'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateStatusAkunBimbingan } from '../../../lib/actions/auth'; // Sesuaikan path jika perlu

export default function VerifikasiAkunButtons({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleAction = (keputusan: 'Setuju' | 'Tolak') => {
    if (keputusan === 'Tolak' && !confirm("Tolak mahasiswa ini? Akunnya tidak akan bisa digunakan.")) return;
    
    startTransition(async () => {
      const result = await updateStatusAkunBimbingan(userId, keputusan);
      if (result.success) {
        router.refresh();
      } else {
        alert(result.message);
      }
    });
  };

  return (
    <div className="flex gap-2 mt-3">
      <button onClick={() => handleAction('Setuju')} disabled={isPending} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-lg transition disabled:opacity-50">
        Terima Bimbingan
      </button>
      <button onClick={() => handleAction('Tolak')} disabled={isPending} className="flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold py-2 rounded-lg transition disabled:opacity-50">
        Tolak
      </button>
    </div>
  );
}