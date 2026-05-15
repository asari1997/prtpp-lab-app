// src/app/(protected)/layanan/perpanjangan/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitPerpanjangan } from '../../../../lib/actions/layanan';

export default function PengajuanPerpanjanganPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const result = await submitPerpanjangan(formData);

    if (result.success) {
      alert('Pengajuan perpanjangan riset berhasil dikirim ke Host dan Admin.');
      router.push('/dashboard');
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link href="/layanan" className="text-sm font-bold text-amber-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm relative overflow-hidden">
        {/* Aksen Visual */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-400 to-amber-500"></div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Perpanjangan Masa Riset</h1>
            <p className="text-slate-500 text-sm">Ajukan tambahan waktu jika target penelitian Anda belum selesai pada batas waktu awal.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-100">
            {/* TANGGAL BERAKHIR LAMA */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Batas Waktu Lama <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                name="tanggal_berakhir_lama" 
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none bg-white"
              />
              <p className="text-[10px] text-slate-500 mt-1">Sesuai surat izin riset sebelumnya.</p>
            </div>
            
            {/* TANGGAL BERAKHIR BARU */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Target Selesai Baru <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                name="tanggal_berakhir_baru" 
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none bg-white"
              />
              <p className="text-[10px] text-slate-500 mt-1">Perkiraan waktu tambahan yang dibutuhkan.</p>
            </div>
          </div>

          {/* ALASAN PERPANJANGAN */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Alasan Keterlambatan / Perpanjangan <span className="text-red-500">*</span></label>
            <textarea 
              name="alasan_perpanjangan" 
              rows={3} 
              required
              placeholder="Contoh: Alat HPLC mengalami perbaikan selama 2 minggu, sehingga jadwal injeksi sampel tertunda..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none resize-none"
            ></textarea>
          </div>

          {/* TARGET CAPAIAN BARU */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Target Capaian di Waktu Tambahan <span className="text-red-500">*</span></label>
            <textarea 
              name="target_capaian" 
              rows={3} 
              required
              placeholder="Contoh: Menyelesaikan ekstraksi sisa 10 sampel dan melakukan uji antioksidan..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none resize-none"
            ></textarea>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-white font-bold py-4 rounded-xl transition shadow-md disabled:opacity-50"
          >
            {isSubmitting ? 'Mengirim Pengajuan...' : 'Ajukan Perpanjangan Riset'}
          </button>
        </form>
      </div>
    </div>
  );
}