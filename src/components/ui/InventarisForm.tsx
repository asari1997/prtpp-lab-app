// src/components/ui/InventarisForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { upsertInventaris } from '../../lib/actions/inventaris';
import { KatalogInventaris } from '../../types/database.types';

interface InventarisFormProps {
  initialData?: KatalogInventaris;
  isAdmin: boolean;
  returnUrl: string; // URL tujuan setelah berhasil simpan (misal: '/dashboard' atau '/admin/inventaris')
}

export default function InventarisForm({ initialData, isAdmin, returnUrl }: InventarisFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    
    const result = await upsertInventaris(formData, initialData?.id);
    
    if (result.success) {
      alert('Data bahan habis pakai berhasil disimpan!');
      router.push(returnUrl);
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} encType="multipart/form-data" className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 transition-colors duration-300">
      
      {/* BANNER INFORMASI KHUSUS BAHAN HABIS PAKAI */}
      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-4 rounded-2xl flex items-start gap-3">
        <span className="text-xl">🧪</span>
        <div>
          <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider">Formulir Bahan Habis Pakai</h4>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
            Form ini khusus untuk entri reagen, bahan kimia, gas, dan consumable lab. Untuk instrumen dan alat permanen, silakan kelola melalui menu <strong>Katalog Alat</strong>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* NAMA BAHAN */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Nama Bahan / Reagen
          </label>
          <input 
            type="text" 
            name="nama_barang" 
            defaultValue={initialData?.nama_barang} 
            required 
            placeholder="Contoh: Ethanol 96% Pro Analisis, DPPH Powder, Gas Argon UP" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
        </div>

        {/* KATEGORI BAHAN */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Kategori Bahan
          </label>
          <select 
            name="kategori" 
            defaultValue={initialData?.kategori || 'Bahan Kimia'} 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
          >
            <option value="Bahan Kimia">Bahan Kimia / Solven</option>
            <option value="Reagen">Reagen / Material Sintesis</option>
            <option value="Gas">Gas Laboratorium</option>
            <option value="Consumables">Consumables (Gloves, Tip, Masker, Kertas Saring)</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        {/* KEPEMILIKAN */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Kepemilikan
          </label>
          {isAdmin ? (
            <select 
              name="kategori_kepemilikan" 
              defaultValue={initialData?.kategori_kepemilikan || 'Fasilitas Lab'} 
              className="w-full px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-500 outline-none bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-400 font-bold transition-colors duration-300"
            >
              <option value="Fasilitas Lab">Fasilitas Lab (Milik PRTPP)</option>
              <option value="Pribadi/Proyek">Pribadi / Proyek Riset</option>
            </select>
          ) : (
            <div className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 cursor-not-allowed transition-colors duration-300">
              Pribadi / Proyek Riset (Terkunci)
              <input type="hidden" name="kategori_kepemilikan" value="Pribadi/Proyek" />
            </div>
          )}
        </div>

        {/* STOK TERSEDIA & SATUAN */}
        <div className="flex gap-3">
          <div className="flex-[2]">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
              Stok Tersedia
            </label>
            <input 
              type="number" 
              name="stok" 
              step="0.01"
              defaultValue={initialData?.stok || 0} 
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
              Satuan
            </label>
            <input 
              type="text" 
              name="satuan" 
              defaultValue={initialData?.satuan} 
              required 
              placeholder="mL, L, gram, pack" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            />
          </div>
        </div>

        {/* STOK MINIMUM (ALERT PERINGATAN KECIL) */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Stok Minimum (Threshold Alert)
          </label>
          <input 
            type="number" 
            name="stok_minimum" 
            step="0.01"
            /* @ts-ignore */
            defaultValue={initialData?.stok_minimum ?? 2} 
            placeholder="Misal: 2 (Peringatan saat stok <= 2)" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
        </div>

        {/* LOKASI SIMPAN */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Lokasi Penyimpanan
          </label>
          <input 
            type="text" 
            name="lokasi_simpan" 
            defaultValue={initialData?.lokasi_simpan} 
            placeholder="Contoh: Lemari Asam B2, Kulkas Reagen 4°C, Rak Bahan Kimia A" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
        </div>

        {/* UPLOAD FOTO BAHAN */}
        <div className="md:col-span-2 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 transition-colors duration-300">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Foto Kemasan / Kemasan Bahan (Opsional)
          </label>
          <div className="flex items-center gap-4">
            {initialData?.gambar && (
              <img src={initialData.gambar} className="w-16 h-16 object-cover rounded-lg border border-slate-300 dark:border-slate-600" alt="Preview" />
            )}
            <div className="flex-1">
              <input 
                type="file" 
                name="gambar" 
                accept="image/*"
                className="w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-emerald-50 dark:file:bg-emerald-900/30 file:text-emerald-700 dark:file:text-emerald-400 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-900/50 transition-colors cursor-pointer"
              />
            </div>
            <input type="hidden" name="gambar_lama" value={initialData?.gambar || ''} />
          </div>
        </div>

        {/* DESKRIPSI & SPESIFIKASI */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">
            Spesifikasi & Instruksi Handling
          </label>
          <textarea 
            name="deskripsi" 
            rows={3}
            defaultValue={initialData?.deskripsi}
            placeholder="Grade kemurnian (PA/Technical), CAS Number, Merek (Merck/Sigma), instruksi penyimpanan (misal: Simpan suhu -20°C, peka cahaya)..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none resize-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          ></textarea>
        </div>

      </div>

      {/* FOOTER ACTION BUTTONS */}
      <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800 transition-colors duration-300">
        <button 
          type="button" 
          onClick={() => router.back()}
          className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          Batal
        </button>
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="px-8 py-3 rounded-xl font-bold text-white bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer shadow-md"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan Bahan'}
        </button>
      </div>

    </form>
  );
}