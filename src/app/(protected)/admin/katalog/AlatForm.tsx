// src/app/(protected)/admin/katalog/AlatForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { upsertAlat } from '../../../../lib/actions/admin';
import InputParameter from './InputParameter';

interface AlatFormProps {
  initialData?: any;
  id?: string;
  opsiKategori?: string[];
  opsiLokasi?: string[];
}

export default function AlatForm({ initialData, id, opsiKategori = [], opsiLokasi = [] }: AlatFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // State untuk kontrol input
  const [isMultiHari, setIsMultiHari] = useState(initialData?.izin_multihari ?? false);
  const [isTanpaBooking, setIsTanpaBooking] = useState(initialData?.is_tanpa_booking ?? false);

  // =========================================================================
  // LOGIKA KOMPRESI INTERATIF (Target Sizing: 50 KB - 80 KB)
  // =========================================================================
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;

          if (width > MAX_WIDTH || height > MAX_HEIGHT) {
            if (width > height) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            } else {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          let quality = 0.85;
          const minSize = 50 * 1024; 
          const maxSize = 80 * 1024; 

          const iterateCompression = (currentQuality: number) => {
            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error('Gagal memproses kanvas gambar.'));
                  return;
                }

                if ((blob.size >= minSize && blob.size <= maxSize) || currentQuality <= 0.1) {
                  resolve(blob);
                } else if (blob.size > maxSize) {
                  quality -= 0.1;
                  iterateCompression(quality);
                } else {
                  resolve(blob);
                }
              },
              'image/jpeg',
              currentQuality
            );
          };

          iterateCompression(quality);
        };
      };
      reader.onerror = (err) => reject(err);
    });
  };
  // =========================================================================

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const currentForm = e.currentTarget;
    const formData = new FormData(currentForm);
    const gambarFile = formData.get('gambar') as File;

    if (gambarFile && gambarFile.size > 0) {
      try {
        setIsLoading(true);
        const compressedBlob = await compressImage(gambarFile);
        formData.set('gambar', compressedBlob, `compressed_${Date.now()}.jpg`);
      } catch (err: any) {
        console.error('🚨 Gagal mengompres gambar:', err);
        setError('Gagal mengompres foto. Silakan coba gunakan foto lain.');
        setIsLoading(false);
        return;
      }
    }

    const result = await upsertAlat(formData, id);

    if (result.success) {
      router.push('/admin/katalog');
    } else {
      setError(result.message || 'Gagal menyimpan data alat');
      setIsLoading(false);
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      encType="multipart/form-data" 
      className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 transition-colors duration-300"
    >
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl text-sm font-bold border border-red-200 dark:border-red-900/50 transition-colors">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Nama Instrumen</label>
          <input 
            type="text" 
            name="nama_alat" 
            required 
            defaultValue={initialData?.nama_alat}
            placeholder="Contoh: Oven Sterilisasi" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500" 
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Kategori Alat</label>
          <input 
            type="text" 
            name="kategori" 
            defaultValue={initialData?.kategori || ''}
            list="list-kategori-alat" 
            required 
            placeholder="Pilih atau ketik kategori baru..." 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500" 
          />
          <datalist id="list-kategori-alat">
            {opsiKategori.map((k, idx) => <option key={`cat-${idx}`} value={k} />)}
          </datalist>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Lokasi Laboratorium</label>
          <input 
            type="text" 
            name="lokasi" 
            defaultValue={initialData?.lokasi || ''}
            list="list-lokasi-lab" 
            required 
            placeholder="Pilih atau ketik ruangan baru..." 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500" 
          />
          <datalist id="list-lokasi-lab">
            {opsiLokasi.map((l, idx) => <option key={`loc-${idx}`} value={l} />)}
          </datalist>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Status Awal</label>
          <select 
            name="status_operasional" 
            required 
            defaultValue={initialData?.status_operasional || 'Tersedia'}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="Tersedia">Tersedia</option>
            <option value="Perbaikan">Perbaikan</option>
            <option value="Rusak">Rusak</option>
          </select>
        </div>

        {/* =========================================================================
            PENGATURAN ATURAN BISNIS ALAT
            ========================================================================= */}
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/50 transition-colors duration-300 mt-2">
          
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative flex items-center pt-0.5">
              <input 
                type="checkbox" 
                name="is_tanpa_booking"
                checked={isTanpaBooking}
                onChange={(e) => setIsTanpaBooking(e.target.checked)}
                className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-900 cursor-pointer"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">Alat Tanpa Reservasi Jadwal</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                Alat ringan (Neraca, Pipet, dll) yang tidak butuh booking tanggal, tapi tetap wajib mengisi logbook penggunaan.
              </span>
            </div>
          </label>

          <label className={`flex items-start gap-3 cursor-pointer group ${isTanpaBooking ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="relative flex items-center pt-0.5">
              <input 
                type="checkbox" 
                name="wajib_acc_admin"
                defaultChecked={initialData?.wajib_acc_admin ?? false}
                disabled={isTanpaBooking}
                className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 dark:bg-slate-900 cursor-pointer"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Wajib ACC Admin Lab</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                Jika tidak dicentang, pengajuan alat ini akan otomatis disetujui (selama syarat pembimbing/host terpenuhi).
              </span>
            </div>
          </label>

          <label className={`flex items-start gap-3 cursor-pointer group ${isTanpaBooking ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="relative flex items-center pt-0.5">
              <input 
                type="checkbox" 
                name="bisa_digunakan_bersama"
                defaultChecked={initialData?.bisa_digunakan_bersama ?? false}
                disabled={isTanpaBooking}
                className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-emerald-600 focus:ring-emerald-600 dark:bg-slate-900 cursor-pointer"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">Bisa Digunakan Bersamaan</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                Izinkan beberapa periset memesan alat ini di rentang jam yang sama (misal: Freezer, Oven).
              </span>
            </div>
          </label>

          {/* OPSI MULTI-HARI */}
          <div className="border-t border-slate-200 dark:border-slate-700/50 pt-5 mt-2">
            <label className={`flex items-start gap-3 cursor-pointer group mb-4 ${isTanpaBooking ? 'opacity-50 pointer-events-none' : ''}`}>
              <div className="relative flex items-center pt-0.5">
                <input
                  type="checkbox"
                  name="izin_multihari"
                  checked={isMultiHari && !isTanpaBooking}
                  onChange={(e) => setIsMultiHari(e.target.checked)}
                  disabled={isTanpaBooking}
                  className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-purple-600 focus:ring-purple-600 dark:bg-slate-900 cursor-pointer"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Izin Reservasi Multi-hari</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                  Izinkan periset memesan alat ini untuk beberapa hari berturut-turut dalam satu kali pengajuan.
                </span>
              </div>
            </label>

            {isMultiHari && !isTanpaBooking && (
              <div className="ml-8 animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Maksimal Hari Reservasi</label>
                <input
                  type="number"
                  name="maksimal_hari_reservasi"
                  min="2"
                  max="60"
                  defaultValue={initialData?.maksimal_hari_reservasi || 5}
                  required={isMultiHari}
                  className="w-full md:w-2/3 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-purple-500 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5">Batasi rentang hari maksimal dalam satu kali ajuan (contoh: 5 hari).</p>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2 mt-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Deskripsi & Spesifikasi Singkat</label>
          <textarea 
            name="deskripsi" 
            rows={4}
            defaultValue={initialData?.spesifikasi?.desc}
            placeholder="Jelaskan fungsi alat atau spesifikasi teknisnya..." 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 resize-none"
          ></textarea>
        </div>

        {/* HIGHLIGHT SPESIFIKASI */}
        <div className="md:col-span-2 bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/50 transition-colors duration-300 mt-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-3 transition-colors">
            Highlight Spesifikasi (Muncul di Kartu Depan)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <input 
                type="text" 
                name="spek_label" 
                defaultValue={initialData?.spesifikasi?.spekKunci?.label}
                placeholder="Contoh Label: Kapasitas / Suhu Max" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <input 
                type="text" 
                name="spek_value" 
                defaultValue={initialData?.spesifikasi?.spekKunci?.value}
                placeholder="Contoh Nilai: 1000 mL / 300 °C" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm transition-colors duration-300 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 transition-colors">
            Kosongkan jika tidak ingin menampilkan kotak highlight di kartu instrumen.
          </p>
        </div>

        {/* INPUT UPLOAD GAMBAR ALAT */}
        <div className="md:col-span-2 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 transition-colors duration-300 mt-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Foto Instrumen (Opsional)</label>
          <div className="flex items-center gap-4">
            {initialData?.spesifikasi?.gambar && (
              <img 
                src={initialData.spesifikasi.gambar} 
                alt="Preview" 
                className="w-16 h-16 object-cover rounded-lg border border-slate-300 dark:border-slate-600"
              />
            )}
            <div className="flex-1">
              <input 
                type="file" 
                name="gambar" 
                accept="image/*"
                className="w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-50 dark:file:bg-blue-900/30 file:text-blue-700 dark:file:text-blue-400 hover:file:bg-blue-100 dark:hover:file:bg-blue-900/50 transition-colors cursor-pointer"
              />
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 transition-colors">Aplikasi akan otomatis mengompres foto menjadi ukuran ringan (50-80 KB).</p>
            </div>
            <input type="hidden" name="gambar_lama" value={initialData?.spesifikasi?.gambar || ''} />
          </div>
        </div>

        {/* INPUT PARAMETER */}
        <div className="md:col-span-2 mt-2">
          <input type="hidden" name="parameter_logbook" id="parameter_logbook" />
          <InputParameter initialData={initialData?.parameter_logbook || []} />
        </div>
      </div>

      <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors duration-300 mt-6">
        <button 
          type="button" 
          onClick={() => router.back()}
          className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold py-3.5 rounded-xl transition-colors duration-300"
        >
          Batal
        </button>
        <button 
          type="submit" 
          disabled={isLoading}
          className="flex-[2] bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md disabled:opacity-70 cursor-pointer"
        >
          {isLoading ? 'Mengompres & Menyimpan...' : 'Simpan Instrumen'}
        </button>
      </div>
    </form>
  );
}