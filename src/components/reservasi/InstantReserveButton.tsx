// src/components/reservasi/InstantReserveButton.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { buatReservasiInstan } from '../../lib/actions/reservasi';

export default function InstantReserveButton({ alatId, isLoggedIn }: { alatId: string, isLoggedIn: boolean }) {
  const [durasiJam, setDurasiJam] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleReserve = async () => {
    if (!isLoggedIn) {
      alert('Silakan masuk (login) terlebih dahulu untuk menggunakan alat ini.');
      router.push('/login');
      return;
    }

    const confirmMulai = window.confirm(
      `Alat akan langsung ditambahkan ke Dasbor Anda untuk durasi ${durasiJam} jam. Lanjutkan?`
    );
    if (!confirmMulai) return;

    setIsLoading(true);
    
    try {
      const result = await buatReservasiInstan(alatId, durasiJam);
      if (result.success) {
        alert(`Berhasil! Alat siap digunakan selama ${durasiJam} jam. Mengarahkan ke Dasbor...`);
        router.push('/dashboard');
      } else {
        alert('Gagal menambahkan alat: ' + result.message);
        setIsLoading(false);
      }
    } catch (error) {
      alert('Terjadi kesalahan sistem.');
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Pilihan Durasi Penggunaan */}
      <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-left">
        <label className="block text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">
          ⏱️ Durasi Penggunaan Alat:
        </label>
        
        <div className="grid grid-cols-4 gap-2 mb-3">
          {[1, 2, 4, 8].map((jam) => (
            <button
              key={jam}
              type="button"
              onClick={() => setDurasiJam(jam)}
              className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                durasiJam === jam
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              {jam} Jam
            </button>
          ))}
        </div>

        {/* Custom Input Durasi */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-medium">Atau tentukan durasi (jam):</span>
          <input
            type="number"
            min="1"
            max="24"
            value={durasiJam}
            onChange={(e) => setDurasiJam(Math.max(1, Math.min(24, Number(e.target.value))))}
            className="w-20 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-center text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Tombol Eksekusi */}
      <button
        onClick={handleReserve}
        disabled={isLoading}
        className="w-full bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white font-black py-4 px-6 rounded-xl transition-all shadow-md shadow-emerald-600/20 disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Memproses ({durasiJam} Jam)...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            Tambahkan ke Dasbor ({durasiJam} Jam)
          </>
        )}
      </button>
    </div>
  );
}