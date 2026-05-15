// src/app/(protected)/dashboard/LogbookModal.tsx
'use client';

import { useState } from 'react';
import { submitLogbook } from '../../../lib/actions/reservasi';

interface LogbookModalProps {
  reservasi: any;
  onClose: () => void;
}

export default function LogbookModal({ reservasi, onClose }: LogbookModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  
  // =========================================================================
  // LOGIKA PARSING CERDAS: Memastikan parameter selalu dibaca sebagai Array
  // =========================================================================
  let parameters: string[] = [];
  const rawParams = reservasi.katalog_alat?.parameter_logbook;
  
  if (Array.isArray(rawParams)) {
    parameters = rawParams;
  } else if (typeof rawParams === 'string' && rawParams.trim() !== '') {
    try {
      // Coba ubah jika formatnya stringify JSON (contoh: '["Suhu", "Tekanan"]')
      parameters = JSON.parse(rawParams);
    } catch {
      // Jika formatnya teks dipisah koma (contoh: "Suhu, Tekanan")
      parameters = rawParams.split(',').map(s => s.trim());
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await submitLogbook(formData, reservasi.id);
    
    if (result.success) {
      onClose();
    } else {
      alert("Gagal menyimpan logbook: " + result.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
          <h3 className="text-xl font-bold text-slate-800">Logbook Penggunaan</h3>
          <p className="text-sm text-slate-500">{reservasi.katalog_alat?.nama_alat}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Kondisi Awal</label>
              <select name="kondisi_awal" required className="w-full p-3 rounded-xl border border-slate-200 text-sm bg-slate-50 font-medium outline-none focus:border-blue-500">
                <option value="Baik">✅ Baik</option>
                <option value="Ada Masalah Kecil">⚠️ Masalah Kecil</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Kondisi Akhir</label>
              <select name="kondisi_akhir" required className="w-full p-3 rounded-xl border border-slate-200 text-sm bg-slate-50 font-medium outline-none focus:border-blue-500">
                <option value="Baik">✅ Baik</option>
                <option value="Perlu Perbaikan">🛠 Perlu Perbaikan</option>
                <option value="Rusak">❌ Rusak</option>
              </select>
            </div>
          </div>

          {/* AREA PARAMETER DINAMIS */}
          {parameters.length > 0 && (
            <div className="space-y-4 pt-2 pb-2 bg-blue-50/50 p-4 rounded-2xl border border-blue-100 mt-4">
              <h4 className="text-xs font-extrabold text-blue-600 uppercase tracking-wider">Parameter Alat Spesifik</h4>
              <div className="grid grid-cols-1 gap-3">
                {parameters.map((param: string) => (
                  <div key={param}>
                    <label className="block text-sm font-bold text-slate-700 mb-1">{param}</label>
                    <input 
                      type="text" 
                      name={`param_${param}`} 
                      required 
                      placeholder={`Masukkan nilai ${param}...`}
                      className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 mt-4">Catatan Kendala (Opsional)</label>
            <textarea 
              name="catatan_kendala" 
              rows={3} 
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Tuliskan jika ada kendala, tumpahan bahan, atau anomali selama penggunaan alat..."
            ></textarea>
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl border border-slate-200 transition"
            >
              Batal
            </button>
            <button 
              type="submit" 
              disabled={isLoading}
              className="flex-[2] py-3 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition disabled:opacity-50"
            >
              {isLoading ? 'Menyimpan...' : 'Simpan & Akhiri Sesi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}