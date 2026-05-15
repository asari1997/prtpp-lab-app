// src/app/(protected)/layanan/lapor-k3/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitLaporK3 } from '../../../../lib/actions/layanan';

export default function LaporK3Page() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  // Set nilai default waktu kejadian ke saat ini (waktu lokal)
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const defaultWaktu = now.toISOString().slice(0, 16);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const result = await submitLaporK3(formData);

    if (result.success) {
      alert('Laporan insiden berhasil dikirim. Tim fasilitas PRTPP akan segera menindaklanjuti.');
      router.push('/layanan');
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link href="/layanan" className="text-sm font-bold text-red-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-sm relative overflow-hidden">
        {/* Aksen visual darurat */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-500 to-orange-500"></div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Formulir Insiden K3</h1>
            <p className="text-slate-500 text-sm">Laporkan kondisi tidak aman atau kecelakaan kerja secara faktual.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} encType="multipart/form-data" className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* JENIS INSIDEN */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Jenis Insiden <span className="text-red-500">*</span></label>
              <select name="jenis_insiden" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-400 outline-none bg-white">
                <option value="">Pilih jenis...</option>
                <option value="Tumpahan Bahan Kimia">Tumpahan Bahan Kimia</option>
                <option value="Alat Pecah / Rusak">Alat Gelas Pecah / Mesin Rusak</option>
                <option value="Kecelakaan Kerja">Kecelakaan Kerja (Luka)</option>
                <option value="Kondisi Berbahaya">Kondisi Berbahaya (Korsleting, Asap)</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            {/* WAKTU KEJADIAN */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Waktu Kejadian <span className="text-red-500">*</span></label>
              <input 
                type="datetime-local" 
                name="waktu_kejadian" 
                defaultValue={defaultWaktu}
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-400 outline-none bg-white"
              />
            </div>
          </div>

          {/* LOKASI */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Lokasi Spesifik Kejadian <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              name="lokasi_kejadian" 
              placeholder="Contoh: Meja Preparasi Lab Terpadu Lt 1 / Fume Hood No 2" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-400 outline-none"
            />
          </div>

          {/* DESKRIPSI KRONOLOGI */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Deskripsi / Kronologi Singkat <span className="text-red-500">*</span></label>
            <textarea 
              name="deskripsi" 
              rows={3} 
              required
              placeholder="Jelaskan bagaimana insiden terjadi dan bahan/alat apa saja yang terlibat..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-400 outline-none resize-none"
            ></textarea>
          </div>

          {/* TINDAKAN SEMENTARA */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tindakan Sementara yang Sudah Dilakukan</label>
            <input 
              type="text" 
              name="tindakan_sementara" 
              placeholder="Contoh: Mematikan saklar utama, Menaburkan pasir di tumpahan..." 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-400 outline-none"
            />
          </div>

          {/* BUKTI FOTO */}
          <div className="bg-red-50 p-5 rounded-2xl border border-red-100">
            <label className="block text-sm font-bold text-red-800 mb-2">Bukti Foto Kondisi (Sangat Disarankan)</label>
            <input 
              type="file" 
              name="foto_insiden" 
              accept="image/*"
              className="w-full text-sm text-red-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-white file:text-red-600 hover:file:bg-red-100 transition cursor-pointer"
            />
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full mt-6 bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-xl transition shadow-md disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {isSubmitting ? 'Mengirim Laporan...' : 'Kirim Laporan Darurat'}
          </button>
        </form>
      </div>
    </div>
  );
}