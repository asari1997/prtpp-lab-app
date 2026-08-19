// src/components/reservasi/InstantReserveButton.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { buatReservasiInstan } from '../../lib/actions/reservasi';

export default function InstantReserveButton({ alatId, isLoggedIn }: { alatId: string, isLoggedIn: boolean }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleReserve = async () => {
    if (!isLoggedIn) {
      alert('Silakan masuk (login) terlebih dahulu untuk menggunakan alat ini.');
      router.push('/login');
      return;
    }

    const confirmMulai = window.confirm('Alat akan langsung ditambahkan ke Dasbor Anda dan statusnya langsung disetujui. Lanjutkan?');
    if (!confirmMulai) return;

    setIsLoading(true);
    
    try {
      const result = await buatReservasiInstan(alatId);
      if (result.success) {
        alert('Berhasil! Alat siap digunakan. Mengarahkan ke Dasbor...');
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
    <button
      onClick={handleReserve}
      disabled={isLoading}
      className="w-full mt-6 bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white font-black py-4 px-6 rounded-xl transition-all shadow-md shadow-emerald-600/20 disabled:opacity-70 flex items-center justify-center gap-2"
    >
      {isLoading ? (
        <>
          <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Memproses...
        </>
      ) : (
        <>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          Tambahkan ke Dasbor (Gunakan Sekarang)
        </>
      )}
    </button>
  );
}