// src/app/(protected)/layanan/lembur/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitLembur } from '../../../../lib/actions/layanan';

export default function PengajuanLemburPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  // Batasi minimal tanggal pengajuan adalah hari ini
  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const result = await submitLembur(formData);

    if (result.success) {
      alert('Pengajuan lembur berhasil dikirim. Silakan pantau status persetujuan di Dasbor Anda.');
      router.push('/dashboard');
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/layanan" className="text-sm font-bold text-amber-600 dark:text-amber-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-amber-200 dark:border-amber-900/50 shadow-sm relative overflow-hidden transition-colors duration-300">
        {/* Aksen visual lembur */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-orange-400 dark:from-amber-600 dark:to-orange-600"></div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800 transition-colors">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 transition-colors">Izin Lembur Riset</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm transition-colors">Pengajuan akses laboratorium di luar jam kerja (16.00 WIB) atau hari libur.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* TANGGAL LEMBUR */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Tanggal Pelaksanaan Lembur <span className="text-red-500 dark:text-red-400">*</span></label>
            <input 
              type="date" 
              name="tanggal_lembur" 
              min={today}
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-amber-400 dark:focus:ring-amber-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-5">
            {/* WAKTU MULAI */}
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Waktu Mulai <span className="text-red-500 dark:text-red-400">*</span></label>
              <input 
                type="time" 
                name="waktu_mulai" 
                defaultValue="16:00"
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-amber-400 dark:focus:ring-amber-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
              />
            </div>
            {/* WAKTU SELESAI */}
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Waktu Selesai <span className="text-red-500 dark:text-red-400">*</span></label>
              <input 
                type="time" 
                name="waktu_selesai" 
                defaultValue="20:00"
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-amber-400 dark:focus:ring-amber-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
              />
            </div>
          </div>

          {/* TUJUAN LEMBUR */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Tujuan / Alasan Lembur <span className="text-red-500 dark:text-red-400">*</span></label>
            <textarea 
              name="tujuan_lembur" 
              rows={4} 
              required
              placeholder="Contoh: Mengawasi proses ekstraksi menggunakan Soxhlet yang membutuhkan waktu 6 jam siklus berjalan..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-amber-400 dark:focus:ring-amber-600 outline-none resize-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            ></textarea>
          </div>

          {/* CATATAN PENTING */}
          <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-900/30 text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed mt-2 transition-colors duration-300">
            <strong>Perhatian:</strong> 
            <ul className="list-disc pl-4 mt-1 space-y-1">
              <li>Pastikan Anda tidak bekerja sendirian di dalam lab saat lembur.</li>
              <li>Tanggung jawab keamanan alat dan keselamatan pribadi sepenuhnya berada pada pemohon dan Host yang menyetujui.</li>
            </ul>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full mt-6 bg-amber-500 dark:bg-amber-600 hover:bg-amber-600 dark:hover:bg-amber-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md disabled:opacity-50"
          >
            {isSubmitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Lembur'}
          </button>
        </form>
      </div>
    </div>
  );
}