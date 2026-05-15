// src/app/(protected)/layanan/lembur/page.tsx
'use client';

import { useState, useTransition } from 'react';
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
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/layanan" className="text-sm font-bold text-amber-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm relative overflow-hidden">
        {/* Aksen visual lembur */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-orange-400"></div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Izin Lembur Riset</h1>
            <p className="text-slate-500 text-sm">Pengajuan akses laboratorium di luar jam kerja (16.00 WIB) atau hari libur.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* TANGGAL LEMBUR */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tanggal Pelaksanaan Lembur <span className="text-red-500">*</span></label>
            <input 
              type="date" 
              name="tanggal_lembur" 
              min={today}
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-5">
            {/* WAKTU MULAI */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Waktu Mulai <span className="text-red-500">*</span></label>
              <input 
                type="time" 
                name="waktu_mulai" 
                defaultValue="16:00"
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none bg-white"
              />
            </div>
            {/* WAKTU SELESAI */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Waktu Selesai <span className="text-red-500">*</span></label>
              <input 
                type="time" 
                name="waktu_selesai" 
                defaultValue="20:00"
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none bg-white"
              />
            </div>
          </div>

          {/* TUJUAN LEMBUR */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tujuan / Alasan Lembur <span className="text-red-500">*</span></label>
            <textarea 
              name="tujuan_lembur" 
              rows={4} 
              required
              placeholder="Contoh: Mengawasi proses ekstraksi menggunakan Soxhlet yang membutuhkan waktu 6 jam siklus berjalan..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-400 outline-none resize-none"
            ></textarea>
          </div>

          {/* CATATAN PENTING */}
          <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-xs text-amber-800 leading-relaxed mt-2">
            <strong>Perhatian:</strong> 
            <ul className="list-disc pl-4 mt-1 space-y-1">
              <li>Pastikan Anda tidak bekerja sendirian di dalam lab saat lembur.</li>
              <li>Tanggung jawab keamanan alat dan keselamatan pribadi sepenuhnya berada pada pemohon dan Host yang menyetujui.</li>
            </ul>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full mt-6 bg-amber-500 hover:bg-amber-600 text-white font-bold py-3.5 rounded-xl transition shadow-md disabled:opacity-50"
          >
            {isSubmitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Lembur'}
          </button>
        </form>
      </div>
    </div>
  );
}