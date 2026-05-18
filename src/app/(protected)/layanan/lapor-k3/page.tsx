// src/app/(protected)/layanan/lapor-k3/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitLaporK3 } from '../../../../lib/actions/layanan';

// === FUNGSI UTILITAS KOMPRESI GAMBAR ===
const compressImage = async (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Batasi dimensi maksimal agar ukuran file turun drastis
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        // Kompres ke format JPEG dengan kualitas 60% (0.6)
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error('Gagal mengompresi gambar'));
            }
          },
          'image/jpeg',
          0.6 
        );
      };
    };
    reader.onerror = (error) => reject(error);
  });
};

export default function LaporK3Page() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const defaultWaktu = now.toISOString().slice(0, 16);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const fileInput = formData.get('foto_insiden') as File;

    // JIKA ADA FILE, LAKUKAN KOMPRESI SEBELUM SUBMIT
    if (fileInput && fileInput.size > 0) {
      try {
        const compressedFile = await compressImage(fileInput);
        formData.set('foto_insiden', compressedFile); // Timpa file asli dengan yang sudah dikompres
      } catch (error) {
        console.error("Gagal melakukan kompresi:", error);
        // Jika gagal kompresi, biarkan menggunakan file asli sebagai cadangan
      }
    }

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
    <div className="max-w-3xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/layanan" className="text-sm font-bold text-red-600 dark:text-red-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-red-200 dark:border-red-900/50 shadow-sm relative overflow-hidden transition-colors duration-300">
        {/* Aksen visual darurat */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-500 to-orange-500 dark:from-red-600 dark:to-orange-600"></div>
        
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800 transition-colors">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 transition-colors">Formulir Insiden K3</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm transition-colors">Laporkan kondisi tidak aman atau kecelakaan kerja secara faktual.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} encType="multipart/form-data" className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* JENIS INSIDEN */}
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Jenis Insiden <span className="text-red-500 dark:text-red-400">*</span></label>
              <select name="jenis_insiden" required className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-red-400 dark:focus:ring-red-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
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
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Waktu Kejadian <span className="text-red-500 dark:text-red-400">*</span></label>
              <input 
                type="datetime-local" 
                name="waktu_kejadian" 
                defaultValue={defaultWaktu}
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-red-400 dark:focus:ring-red-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
              />
            </div>
          </div>

          {/* LOKASI */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Lokasi Spesifik Kejadian <span className="text-red-500 dark:text-red-400">*</span></label>
            <input 
              type="text" 
              name="lokasi_kejadian" 
              placeholder="Contoh: Meja Preparasi Lab Terpadu Lt 1 / Fume Hood No 2" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-red-400 dark:focus:ring-red-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            />
          </div>

          {/* DESKRIPSI KRONOLOGI */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Deskripsi / Kronologi Singkat <span className="text-red-500 dark:text-red-400">*</span></label>
            <textarea 
              name="deskripsi" 
              rows={3} 
              required
              placeholder="Jelaskan bagaimana insiden terjadi dan bahan/alat apa saja yang terlibat..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-red-400 dark:focus:ring-red-600 outline-none resize-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            ></textarea>
          </div>

          {/* TINDAKAN SEMENTARA */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Tindakan Sementara yang Sudah Dilakukan</label>
            <input 
              type="text" 
              name="tindakan_sementara" 
              placeholder="Contoh: Mematikan saklar utama, Menaburkan pasir di tumpahan..." 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-red-400 dark:focus:ring-red-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            />
          </div>

          {/* BUKTI FOTO */}
          <div className="bg-red-50 dark:bg-red-900/10 p-5 rounded-2xl border border-red-100 dark:border-red-900/30 transition-colors duration-300">
            <label className="block text-sm font-bold text-red-800 dark:text-red-400 mb-2 transition-colors">Bukti Foto Kondisi (Sangat Disarankan)</label>
            <input 
              type="file" 
              name="foto_insiden" 
              accept="image/*"
              className="w-full text-sm text-red-700 dark:text-red-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-white dark:file:bg-slate-800 file:text-red-600 dark:file:text-red-400 hover:file:bg-red-100 dark:hover:file:bg-slate-700 transition-colors cursor-pointer"
            />
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full mt-6 bg-red-600 dark:bg-red-600 hover:bg-red-700 dark:hover:bg-red-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {isSubmitting ? 'Mengirim Laporan...' : 'Kirim Laporan Darurat'}
          </button>
        </form>
      </div>
    </div>
  );
}