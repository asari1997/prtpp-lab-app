// src/app/(protected)/layanan/bebas-lab/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitBebasLab } from '../../../../lib/actions/layanan';

export default function BebasLabPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const result = await submitBebasLab(new FormData(e.currentTarget));
    if (result.success) {
      alert('Pengajuan Bebas Lab terkirim. Menunggu verifikasi Host dan Admin.');
      router.push('/dashboard');
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/layanan" className="text-sm font-bold text-emerald-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-emerald-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
        
        <h1 className="text-2xl font-extrabold text-slate-800 mb-2">Surat Bebas Laboratorium</h1>
        <p className="text-slate-500 text-sm mb-6 pb-6 border-b border-slate-100">Verifikasi tahap akhir untuk menyatakan riset Anda telah selesai sepenuhnya.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tanggal Selesai Riset</label>
            <input type="date" name="tanggal_selesai" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-400 outline-none" />
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
            <p className="text-sm font-bold text-slate-700 mb-2">Checklist Kewajiban (Wajib Centang Semua):</p>
            
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" name="cek_kebersihan" required className="mt-1 w-5 h-5 accent-emerald-600" />
              <span className="text-sm text-slate-600">Saya telah membersihkan meja kerja, lemari asam, dan seluruh peralatan gelas yang saya gunakan.</span>
            </label>
            
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" name="cek_alat_bahan" required className="mt-1 w-5 h-5 accent-emerald-600" />
              <span className="text-sm text-slate-600">Saya telah mengembalikan seluruh instrumen, sisa bahan kimia, dan membuang limbah pada tempat yang sesuai.</span>
            </label>
            
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" name="cek_data_laporan" required className="mt-1 w-5 h-5 accent-emerald-600" />
              <span className="text-sm text-slate-600">Saya telah menyerahkan salinan data riset / *logbook* kepada Host pembimbing (wajib).</span>
            </label>
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition shadow-md disabled:opacity-50">
            {isSubmitting ? 'Mengirim...' : 'Ajukan Bebas Lab'}
          </button>
        </form>
      </div>
    </div>
  );
}