// src/app/(protected)/superadmin/TombolAturKuota.tsx
'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; // <-- 1. Import createPortal
import { setKuotaKelris } from '../../../lib/actions/admin';

interface Props {
  kelris: string;
  kuotaData?: { kuota_jenjang: Record<string, number> };
  jenjangList: string[];
}

export default function TombolAturKuota({ kelris, kuotaData, jenjangList }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // 2. State untuk memastikan Portal hanya di-render di Client (menghindari error Next.js SSR)
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (kelris.includes('Tidak Ditentukan') || kelris.includes('Tidak Ditemukan') || kelris.includes('Belum Ada Host')) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      const result = await setKuotaKelris(formData);
      
      if (result?.success) {
        setIsOpen(false); 
      } else {
        alert(`Gagal: ${result?.message || 'Kesalahan tidak diketahui'}`);
      }
    } catch (error) {
      console.error(error);
      alert('Terjadi kesalahan jaringan atau server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button 
        onClick={(e) => { e.preventDefault(); setIsOpen(true); }}
        className="flex items-center gap-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 font-bold px-3 py-1 rounded-lg text-xs border border-purple-200 dark:border-purple-800/50 transition-colors cursor-pointer"
      >
        ⚙️ Atur Kuota
      </button>

      {/* 3. Gunakan createPortal untuk melempar Modal langsung ke document.body */}
      {isOpen && mounted && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200 border border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100">Atur Kuota Eksternal</h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-rose-500 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <input type="hidden" name="nama_kelris" value={kelris} />
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kelompok Riset</label>
                <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300">
                  {kelris}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-3">Maksimal Eksternal Per Jenjang</label>
                
                <div className="space-y-3">
                  {jenjangList.map(jenjang => (
                    <div key={jenjang} className="flex items-center justify-between gap-4 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                      <span className="font-bold text-sm text-slate-700 dark:text-slate-200 ml-2">{jenjang}</span>
                      <input 
                        type="number" 
                        name={`kuota_${jenjang}`} 
                        min="0"
                        defaultValue={kuotaData?.kuota_jenjang?.[jenjang] || 0}
                        className="w-20 px-3 py-2 text-center rounded-lg border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500 font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  ))}
                </div>

                <p className="text-[10px] text-slate-400 font-medium mt-3">Isi "0" jika belum ada batasan spesifik untuk jenjang tersebut.</p>
              </div>

              <div className="pt-2 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-50 flex justify-center items-center"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}