// src/app/inventaris/ajukan/[id]/FormAjukanClient.tsx
'use client';

import { useState } from 'react';
import { submitPengajuan } from '../../../../lib/actions/inventaris';

export default function FormAjukanClient({ barang }: { barang: any }) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    
    try {
      const res = await submitPengajuan(formData);

      if (res?.success) {
        // Navigasi eksplisit client-side yang terjamin di Netlify
        window.location.href = '/dashboard';
      } else {
        alert(res?.message || 'Gagal mengirim pengajuan.');
        setLoading(false);
      }
    } catch {
      alert('Terjadi kesalahan koneksi saat mengajukan.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="inventaris_id" value={barang.id} />

      <div>
        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
          Jumlah yang Diminta ({barang.satuan})
        </label>
        <input 
          type="number" 
          name="jumlah_diminta"
          step="0.01" 
          max={barang.stok}
          min="0.01"
          required 
          placeholder={`Maksimal: ${barang.stok}`} 
          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
          Tujuan Penggunaan (Judul Riset / Proyek)
        </label>
        <textarea 
          name="tujuan_penggunaan" 
          rows={3}
          required
          placeholder="Jelaskan secara singkat untuk apa bahan ini digunakan..." 
          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300 resize-none"
        ></textarea>
      </div>

      <button 
        type="submit" 
        disabled={loading}
        className="w-full bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-emerald-200 dark:hover:shadow-none active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan'}
      </button>
    </form>
  );
}