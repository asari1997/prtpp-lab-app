// src/app/(protected)/admin/inventaris/AmbilBarangButton.tsx
'use client';

import { useTransition } from 'react';
import { tandaiBarangDiambil } from '../../../../lib/actions/inventaris';

export default function AmbilBarangButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  const handleAmbil = () => {
    if (!confirm('Konfirmasi bahwa barang ini sudah diserahkan secara fisik kepada pemohon?')) return;
    
    startTransition(async () => {
      const result = await tandaiBarangDiambil(id);
      if (result && !result.success) alert(result.message);
    });
  };

  return (
    <button
      onClick={handleAmbil}
      disabled={isPending}
      className="mt-4 w-full bg-blue-50 hover:bg-blue-600 dark:bg-blue-950/40 dark:hover:bg-blue-600 text-blue-700 hover:text-white dark:text-blue-400 dark:hover:text-white border border-blue-200 dark:border-blue-900/60 text-xs font-bold py-2.5 rounded-xl transition-all duration-300 disabled:opacity-50 flex justify-center items-center gap-2"
    >
      {isPending ? 'Mencatat...' : 'Konfirmasi Diserahkan ✅'}
    </button>
  );
}