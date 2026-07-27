// src/app/(protected)/dashboard/EditProfileModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../../lib/supabase/client';

type Profile = {
  id: string;
  nama_lengkap: string;
  no_hp: string;
  instansi: string;
  asal_kelris?: string;
  jenjang_eksternal?: string;
  nim_nik?: string;
  program_studi?: string;
  tipe_user: string;
};

export default function EditProfileModal({ profile }: { profile: Profile }) {
  const router = useRouter();
  const supabase = createClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // State untuk menyimpan daftar Kelompok Riset dari master_data
  const [kelrisOptions, setKelrisOptions] = useState<string[]>([]);

  const isInternal = profile.tipe_user?.toLowerCase().includes('internal');

  // Form State
  const [formData, setFormData] = useState({
    nama_lengkap: profile.nama_lengkap || '',
    no_hp: profile.no_hp || '',
    instansi: profile.instansi || '',
    asal_kelris: profile.asal_kelris || '',
    jenjang_eksternal: profile.jenjang_eksternal || '',
    nim_nik: profile.nim_nik || '',
    program_studi: profile.program_studi || '',
  });

  // Fetch Master Data (Kelompok Riset) saat modal dibuka
  useEffect(() => {
    if (isOpen && isInternal) {
      const fetchKelris = async () => {
        const { data } = await supabase
          .from('master_data')
          .select('nilai')
          .eq('kategori', 'KELOMPOK_RISET')
          .order('nilai', { ascending: true });
          
        if (data) {
          setKelrisOptions(data.map(item => item.nilai));
        }
      };
      fetchKelris();
    }
  }, [isOpen, isInternal, supabase]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const updatePayload: any = {
      nama_lengkap: formData.nama_lengkap,
      no_hp: formData.no_hp,
    };

    if (isInternal) {
      updatePayload.asal_kelris = formData.asal_kelris;
    } else {
      updatePayload.instansi = formData.instansi;
      updatePayload.jenjang_eksternal = formData.jenjang_eksternal;
      updatePayload.nim_nik = formData.nim_nik;
      updatePayload.program_studi = formData.program_studi;
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', profile.id);

    if (updateError) {
      setError(updateError.message);
      setIsLoading(false);
      return;
    }

    // Eksekusi auto-insert ke master_data jika user mengetik Kelris baru (Opsional)
    if (isInternal && formData.asal_kelris) {
      const kelrisBaru = formData.asal_kelris.trim();
      const isExist = kelrisOptions.some(opt => opt.toLowerCase() === kelrisBaru.toLowerCase());
      
      if (!isExist) {
        await supabase.from('master_data').insert([{ kategori: 'KELOMPOK_RISET', nilai: kelrisBaru }]);
      }
    }

    setIsOpen(false);
    setIsLoading(false);
    router.refresh();
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 z-20 border border-white/20"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
        Edit Profil
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-lg p-6 md:p-8 my-8 relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
              Edit Profil Anda
            </h2>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-bold mb-4 border border-red-100">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Nama Lengkap</label>
                <input type="text" name="nama_lengkap" value={formData.nama_lengkap} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">No. WhatsApp</label>
                <input type="text" name="no_hp" value={formData.no_hp} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" />
              </div>

              {isInternal && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Kelompok Riset</label>
                  
                  {/* PENGGUNAAN DATALIST UNTUK AUTOCOMPLETE OPSI */}
                  <input 
                    type="text" 
                    name="asal_kelris" 
                    value={formData.asal_kelris} 
                    onChange={handleChange} 
                    list="kelris-options" // Menghubungkan input dengan datalist
                    required 
                    placeholder="Ketik atau pilih dari daftar..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" 
                  />
                  <datalist id="kelris-options">
                    {kelrisOptions.map((opt, idx) => (
                      <option key={idx} value={opt} />
                    ))}
                  </datalist>
                </div>
              )}

              {!isInternal && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">NIM / NIK</label>
                    <input type="text" name="nim_nik" value={formData.nim_nik} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Instansi / Universitas</label>
                    <input type="text" name="instansi" value={formData.instansi} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Fakultas / Prodi</label>
                      <input type="text" name="program_studi" value={formData.program_studi} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Jenjang</label>
                      <select name="jenjang_eksternal" value={formData.jenjang_eksternal} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-colors">
                        <option value="S1">S1</option>
                        <option value="S2">S2</option>
                        <option value="S3">S3</option>
                        <option value="D3/D4">D3/D4</option>
                        <option value="Postdoc">Postdoc</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 italic">
                *Pembaruan NIP tidak dapat dilakukan secara mandiri. Hubungi Koordinator Lab jika terdapat kesalahan pengisian NIP.
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsOpen(false)} disabled={isLoading} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 px-4 py-3 rounded-xl font-bold text-sm transition-colors">
                  Batal
                </button>
                <button type="submit" disabled={isLoading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
                  {isLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}