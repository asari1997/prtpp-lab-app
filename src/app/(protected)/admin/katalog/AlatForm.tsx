// src/app/(protected)/admin/katalog/AlatForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { upsertAlat } from '../../../../lib/actions/admin';
import InputParameter from './InputParameter'; // <-- Impor komponen parameter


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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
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
      className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6"
    >
      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 mb-2">Nama Instrumen</label>
          <input 
            type="text" 
            name="nama_alat" 
            required 
            defaultValue={initialData?.nama_alat}
            placeholder="Contoh: Oven Sterilisasi" 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition" 
          />
        </div>

        {/* 2. Ubah Input Kategori Alat menggunakan Datalist */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">Kategori Alat</label>
        <input 
          type="text" 
          name="kategori" 
          defaultValue={initialData?.kategori || ''}
          list="list-kategori-alat" 
          required 
          placeholder="Pilih atau ketik kategori baru..." 
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" 
        />
        <datalist id="list-kategori-alat">
          {opsiKategori.map((k, idx) => <option key={`cat-${idx}`} value={k} />)}
        </datalist>
      </div>

        {/* 3. Ubah Input Lokasi Lab menggunakan Datalist */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">Lokasi Laboratorium</label>
        <input 
          type="text" 
          name="lokasi" 
          defaultValue={initialData?.lokasi || ''}
          list="list-lokasi-lab" 
          required 
          placeholder="Pilih atau ketik ruangan baru..." 
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" 
        />
        <datalist id="list-lokasi-lab">
          {opsiLokasi.map((l, idx) => <option key={`loc-${idx}`} value={l} />)}
        </datalist>
      </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Status Awal</label>
          <select 
            name="status_operasional" 
            required 
            defaultValue={initialData?.status_operasional || 'Tersedia'}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition bg-white"
          >
            <option value="Tersedia">Tersedia</option>
            <option value="Perbaikan">Perbaikan</option>
            <option value="Rusak">Rusak</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-slate-700 mb-2">Deskripsi & Spesifikasi Singkat</label>
          <textarea 
            name="deskripsi" 
            rows={4}
            defaultValue={initialData?.spesifikasi?.desc}
            placeholder="Jelaskan fungsi alat atau spesifikasi teknisnya..." 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition"
          ></textarea>
        </div>

        {/* ====================================================== */}
        {/* TAMBAHAN: INPUT SPESIFIKASI KUNCI (HIGHLIGHT CARD)       */}
        {/* ====================================================== */}
        <div className="md:col-span-2 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
          <label className="block text-sm font-bold text-slate-700 mb-3">
            Highlight Spesifikasi (Muncul di Kartu Depan)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <input 
                type="text" 
                name="spek_label" 
                defaultValue={initialData?.spesifikasi?.spekKunci?.label}
                placeholder="Contoh Label: Kapasitas / Suhu Max" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
              />
            </div>
            <div>
              <input 
                type="text" 
                name="spek_value" 
                defaultValue={initialData?.spesifikasi?.spekKunci?.value}
                placeholder="Contoh Nilai: 1000 mL / 300 °C" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">
            Kosongkan jika tidak ingin menampilkan kotak highlight di kartu instrumen.
          </p>
        </div>
        {/* ====================================================== */}

        {/* ====================================================== */}
        {/* TAMBAHAN: INPUT UPLOAD GAMBAR ALAT                       */}
        {/* ====================================================== */}
        <div className="md:col-span-2 bg-slate-50 p-5 rounded-2xl border border-slate-200">
          <label className="block text-sm font-bold text-slate-700 mb-2">Foto Instrumen (Opsional)</label>
          <div className="flex items-center gap-4">
            {initialData?.spesifikasi?.gambar && (
              <img 
                src={initialData.spesifikasi.gambar} 
                alt="Preview" 
                className="w-16 h-16 object-cover rounded-lg border border-slate-300"
              />
            )}
            <div className="flex-1">
              <input 
                type="file" 
                name="gambar" 
                accept="image/*"
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition cursor-pointer"
              />
              <p className="text-[10px] text-slate-400 mt-1">Format: JPG, PNG. Maksimal 100KB.</p>
            </div>
            {/* Simpan URL gambar lama jika tidak diganti */}
            <input type="hidden" name="gambar_lama" value={initialData?.spesifikasi?.gambar || ''} />
          </div>
        </div>
        {/* ====================================================== */}

        {/* --- KOMPONEN INPUT PARAMETER DISISIPKAN DI SINI --- */}
        <div className="md:col-span-2 mt-2">
          <InputParameter initialData={initialData?.parameter_logbook || []} />
        </div>
      </div>

      <div className="flex gap-4 pt-4">
        <button 
          type="button" 
          onClick={() => router.back()}
          className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-3.5 rounded-xl transition"
        >
          Batal
        </button>
        <button 
          type="submit" 
          disabled={isLoading}
          className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-md disabled:opacity-70"
        >
          {isLoading ? 'Menyimpan...' : 'Simpan Instrumen'}
        </button>
      </div>
    </form>
  );
}