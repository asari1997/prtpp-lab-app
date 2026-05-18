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
      alert('Data inventaris berhasil disimpan!');
      router.push(returnUrl);
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} encType="multipart/form-data" className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 transition-colors duration-300">
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* NAMA BARANG */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Nama Barang / Bahan</label>
          <input 
            type="text" 
            name="nama_barang" 
            defaultValue={initialData?.nama_barang} 
            required 
            placeholder="Contoh: Etanol 96%, Beaker Glass 500ml" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
        </div>

        {/* KATEGORI */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Kategori Barang</label>
          <select 
            name="kategori" 
            defaultValue={initialData?.kategori || 'Bahan Kimia'} 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
          >
            <option value="Bahan Kimia">Bahan Kimia</option>
            <option value="Alat Gelas">Alat Gelas</option>
            <option value="Micropipet">Micropipet</option>
            <option value="Lainnya">Lainnya (Glove, Masker, dll)</option>
          </select>
        </div>

        {/* KEPEMILIKAN (Hanya Aktif untuk Admin) */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Kepemilikan</label>
          {isAdmin ? (
            <select 
              name="kategori_kepemilikan" 
              defaultValue={initialData?.kategori_kepemilikan || 'Fasilitas Lab'} 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-emerald-900/50 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-500 outline-none bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-400 transition-colors duration-300"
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

        {/* STOK & SATUAN */}
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Stok Tersedia</label>
            <input 
              type="number" 
              name="stok" 
              step="0.01"
              defaultValue={initialData?.stok || 0} 
              required 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
            />
          </div>
          <div className="w-1/3">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Satuan</label>
            <input 
              type="text" 
              name="satuan" 
              defaultValue={initialData?.satuan} 
              required 
              placeholder="mL, gr, pcs" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
            />
          </div>
        </div>

        {/* LOKASI SIMPAN */}
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Lokasi Penyimpanan</label>
          <input 
            type="text" 
            name="lokasi_simpan" 
            defaultValue={initialData?.lokasi_simpan} 
            placeholder="Contoh: Lemari Kaca A, Kulkas Lab Terpadu" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
        </div>

        {/* UPLOAD FOTO */}
        <div className="md:col-span-2 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/50 transition-colors duration-300">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Foto Barang (Opsional)</label>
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

        {/* DESKRIPSI */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Deskripsi Tambahan</label>
          <textarea 
            name="deskripsi" 
            rows={3}
            defaultValue={initialData?.deskripsi}
            placeholder="Catatan merek, spesifikasi kemurnian, atau instruksi handling..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-600 outline-none resize-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          ></textarea>
        </div>
      </div>

      <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800 transition-colors duration-300">
        <button 
          type="button" 
          onClick={() => router.back()}
          className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Batal
        </button>
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="px-8 py-3 rounded-xl font-bold text-white bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:opacity-50 transition-all flex items-center gap-2"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan Inventaris'}
        </button>
      </div>
    </form>
  );
}