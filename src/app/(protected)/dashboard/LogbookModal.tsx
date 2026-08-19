// src/app/(protected)/dashboard/LogbookModal.tsx
'use client';

import { useState } from 'react';
import { submitLogbook } from '../../../lib/actions/reservasi';
import { Star } from 'lucide-react';

interface LogbookModalProps {
  reservasi: any;
  onClose: () => void;
}

export default function LogbookModal({ reservasi, onClose }: LogbookModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  
  // State untuk Rating
  const [ratingAlat, setRatingAlat] = useState(0);
  const [ratingLayanan, setRatingLayanan] = useState(0);
  const [hoverAlat, setHoverAlat] = useState(0);
  const [hoverLayanan, setHoverLayanan] = useState(0);
  
  // =========================================================================
  // LOGIKA PARSING CERDAS YANG DIPERKUAT (Robust Parsing)
  // =========================================================================
  let parameters: string[] = [];
  const rawParams = reservasi.katalog_alat?.parameter_logbook;
  
  if (rawParams) {
    if (Array.isArray(rawParams)) {
      parameters = rawParams;
    } else if (typeof rawParams === 'string' && rawParams.trim() !== '') {
      try {
        const parsed = JSON.parse(rawParams);
        if (Array.isArray(parsed)) {
          parameters = parsed;
        } else {
          parameters = [parsed.toString()];
        }
      } catch {
        parameters = rawParams.split(',').map(s => s.trim()).filter(s => s !== '');
      }
    } else if (typeof rawParams === 'object') {
       // Menangani kasus jika JSONB Supabase mengembalikan object, bukan array
       // Contoh: { "0": "Suhu", "1": "Waktu" }
       parameters = Object.values(rawParams).map(String);
    }
  }

  // Membersihkan array dari elemen kosong
  parameters = parameters.filter(param => param && param.trim() !== '');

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
    // FIX SCROLLING: Menghapus 'transition-all duration-300' dari container utama yang sering menyebabkan layout thrashing saat scroll
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-200 border border-slate-100 dark:border-slate-800 transition-colors">
        
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 transition-colors">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">Logbook & Ulasan Akhir</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 transition-colors">{reservasi.katalog_alat?.nama_alat}</p>
        </div>

        {/* FIX SCROLLING: Menggunakan overscroll-contain agar scroll tidak bocor ke body belakang */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8 max-h-[75vh] overflow-y-auto overscroll-contain">
          
          {/* ============================== */}
          {/* BAGIAN 1: PENGISIAN LOGBOOK */}
          {/* ============================== */}
          <div>
            <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-4 border-l-4 border-blue-500 pl-3">Data Pemakaian Alat</h4>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 transition-colors">Kondisi Awal</label>
                <select 
                  name="kondisi_awal" 
                  required 
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-slate-50 dark:bg-slate-950 font-medium outline-none focus:border-blue-500 dark:focus:border-blue-600 text-slate-800 dark:text-slate-200 transition-colors duration-300"
                >
                  <option value="Baik">✅ Baik</option>
                  <option value="Ada Masalah Kecil">⚠️ Masalah Kecil</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 transition-colors">Kondisi Akhir</label>
                <select 
                  name="kondisi_akhir" 
                  required 
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-slate-50 dark:bg-slate-950 font-medium outline-none focus:border-blue-500 dark:focus:border-blue-600 text-slate-800 dark:text-slate-200 transition-colors duration-300"
                >
                  <option value="Baik">✅ Baik</option>
                  <option value="Perlu Perbaikan">🛠 Perlu Perbaikan</option>
                  <option value="Rusak">❌ Rusak</option>
                </select>
              </div>
            </div>

            {/* AREA PARAMETER DINAMIS YANG TELAH DIPERBAIKI */}
            {parameters.length > 0 && (
              <div className="space-y-4 pt-4 pb-4 bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/50 mb-4 transition-colors duration-300">
                <h4 className="text-xs font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider transition-colors">Parameter Alat Spesifik</h4>
                <div className="grid grid-cols-1 gap-3">
                  {parameters.map((param: string, index: number) => (
                    <div key={`${param}-${index}`}>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">{param}</label>
                      <input 
                        type="text" 
                        name={`param_${param}`} 
                        required 
                        placeholder={`Masukkan nilai ${param}...`}
                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 transition-colors">Catatan Kendala Logbook (Opsional)</label>
              <textarea 
                name="catatan_kendala" 
                rows={2} 
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 resize-none transition-colors duration-300"
                placeholder="Tuliskan jika ada anomali atau tumpahan selama pengoperasian..."
              ></textarea>
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* ============================== */}
          {/* BAGIAN 2: ULASAN & EVALUASI */}
          {/* ============================== */}
          <div>
            <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-4 border-l-4 border-amber-500 pl-3">Evaluasi Layanan Lab</h4>
            
            <div className="bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-5 mb-4 flex flex-col sm:flex-row gap-6 justify-between items-center">
              
              {/* Rating Instrumen */}
              <div className="flex flex-col items-center sm:items-start">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">Rating Instrumen</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={`alat-${star}`}
                      type="button"
                      onMouseEnter={() => setHoverAlat(star)}
                      onMouseLeave={() => setHoverAlat(0)}
                      onClick={() => setRatingAlat(star)}
                      className={`transition-colors focus:outline-none ${
                        star <= (hoverAlat || ratingAlat) ? "text-amber-400 drop-shadow-sm" : "text-slate-300 dark:text-slate-700"
                      }`}
                    >
                      <Star className="w-6 h-6" fill={star <= (hoverAlat || ratingAlat) ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <input type="hidden" name="rating_alat" value={ratingAlat} />
              </div>

              {/* Garis Pemisah (Hanya di mode Desktop) */}
              <div className="hidden sm:block w-px h-12 bg-slate-200 dark:bg-slate-800"></div>

              {/* Rating Layanan/Admin */}
              <div className="flex flex-col items-center sm:items-start">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">Rating Layanan</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={`layan-${star}`}
                      type="button"
                      onMouseEnter={() => setHoverLayanan(star)}
                      onMouseLeave={() => setHoverLayanan(0)}
                      onClick={() => setRatingLayanan(star)}
                      className={`transition-colors focus:outline-none ${
                        star <= (hoverLayanan || ratingLayanan) ? "text-amber-400 drop-shadow-sm" : "text-slate-300 dark:text-slate-700"
                      }`}
                    >
                      <Star className="w-6 h-6" fill={star <= (hoverLayanan || ratingLayanan) ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <input type="hidden" name="rating_layanan" value={ratingLayanan} />
              </div>

            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 transition-colors">Saran & Ulasan Sistem (Opsional)</label>
              <textarea 
                name="ulasan_teks" 
                rows={2} 
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 dark:focus:ring-amber-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 resize-none transition-colors duration-300"
                placeholder="Bagaimana kami bisa meningkatkan layanan dan fasilitas riset ini?"
              ></textarea>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 py-3 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-all"
            >
              Batal
            </button>
            <button 
              type="submit" 
              disabled={isLoading || ratingAlat === 0 || ratingLayanan === 0} // Wajibkan rating terisi
              title={ratingAlat === 0 || ratingLayanan === 0 ? "Mohon berikan rating terlebih dahulu" : ""}
              className="flex-[2] py-3 text-sm font-black text-white bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Menyimpan...' : 'Simpan & Akhiri Sesi'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}