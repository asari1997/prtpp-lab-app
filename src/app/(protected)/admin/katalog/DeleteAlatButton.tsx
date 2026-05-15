// src/app/(protected)/admin/katalog/DeleteAlatButton.tsx
'use client';

import { useTransition } from 'react';
import { hapusAlat } from '../../../../lib/actions/admin';

export default function DeleteAlatButton({ id, nama }: { id: string, nama: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button 
      onClick={() => {
          if (confirm(`Apakah Anda yakin ingin menghapus ${nama} dari katalog?`)) {
            // PERBAIKAN: Tambahkan kurung kurawal { } dan titik koma
            startTransition(() => { 
              hapusAlat(id); 
            });
          }
        }}
      disabled={isPending}
      className="text-red-600 hover:text-red-700 font-bold text-sm disabled:opacity-50"
    >
      {isPending ? 'Hapus...' : 'Hapus'}
    </button>
  );
}