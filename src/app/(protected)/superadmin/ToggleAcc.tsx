// src/app/(protected)/superadmin/ToggleAcc.tsx
'use client';

import { useState, useTransition } from 'react';
import { toggleAccAdmin } from '../../../lib/actions/admin';

export default function ToggleAcc({ isWajibAcc }: { isWajibAcc: boolean }) {
  const [isPending, startTransition] = useTransition();
  // State lokal agar tombol bergeser seketika tanpa jeda
  const [localToggle, setLocalToggle] = useState(isWajibAcc);

  const handleToggle = () => {
    const nextStatus = !localToggle;
    setLocalToggle(nextStatus); // Ubah visualnya seketika (Optimistic UI)

    startTransition(async () => {
      const result = await toggleAccAdmin(localToggle);
      if (result && !result.success) {
        alert(result.message);
        setLocalToggle(localToggle); // Kembalikan posisi jika server menolak
      }
    });
  };

  return (
    <div className="flex flex-col md:flex-row items-start md:items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm gap-4 transition-colors duration-300">
      <div className="flex flex-col pr-0 md:pr-4">
        <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 transition-colors">Status: Wajib ACC Admin</span>
        <span className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed transition-colors">
          {localToggle 
            ? 'Aktif: Semua pengajuan (internal maupun eksternal) WAJIB mendapat persetujuan akhir dari Admin Lab.' 
            : 'Nonaktif: Peneliti internal OTOMATIS disetujui (Auto-Approve). Peneliti eksternal hanya butuh ACC Host.'}
        </span>
      </div>
      <button 
        onClick={handleToggle}
        disabled={isPending}
        className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none shadow-inner disabled:opacity-50 ${
          localToggle ? 'bg-blue-600 dark:bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span className={`inline-block h-6 w-6 transform rounded-full bg-white dark:bg-slate-100 transition-transform shadow-sm ${localToggle ? 'translate-x-7' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}