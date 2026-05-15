// src/app/(protected)/dashboard/CancelButton.tsx
'use client';

import { useTransition } from 'react';
import { batalkanReservasi } from '../../../lib/actions/reservasi'; // <-- Perbaikan jalur impor di sini

export default function CancelButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        if (confirm('Apakah Anda yakin ingin membatalkan reservasi ini?')) {
          startTransition(() => { batalkanReservasi(id); });
        }
      }}
      disabled={isPending}
      className="text-[10px] font-bold text-red-600 hover:text-red-700 disabled:opacity-50 mt-1"
    >
      {isPending ? 'Membatalkan...' : 'Batalkan Reservasi'}
    </button>
  );
}