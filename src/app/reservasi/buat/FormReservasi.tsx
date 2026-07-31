// src/app/reservasi/buat/FormReservasi.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitReservasi } from '../../../lib/actions/reservasi';

export default function FormReservasi({ alat, user, tanggalPilihanStr }: any) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State untuk melacak opsi multi-hari
  const [isMultiHari, setIsMultiHari] = useState(false);
  
  const router = useRouter();

  const tanggalObj = new Date(tanggalPilihanStr);
  const year = tanggalObj.getFullYear();
  const month = String(tanggalObj.getMonth() + 1).padStart(2, '0');
  const day = String(tanggalObj.getDate()).padStart(2, '0');
  const localDateStr = `${year}-${month}-${day}`;

  const isEksternal = user.tipe_user !== 'Internal';
  const tidakPunyaHost = isEksternal && !user.host_id;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (tidakPunyaHost) return;

    const formData = new FormData(e.currentTarget);

    // =========================================================================
    // VALIDASI FRONTEND: Cek Batas Maksimal Multi-hari
    // =========================================================================
    if (isMultiHari) {
      const tanggalAkhirStr = formData.get('tanggal_akhir_multihari') as string;
      if (tanggalAkhirStr) {
        const endDate = new Date(tanggalAkhirStr);
        const startDate = new Date(localDateStr);
        
        // Hitung selisih hari (dalam milidetik, diubah ke hari)
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 agar hari pertama dihitung

        if (diffDays > (alat.maksimal_hari_reservasi || 1)) {
          alert(`⚠️ Pengajuan ditolak: Maksimal reservasi untuk instrumen ini adalah ${alat.maksimal_hari_reservasi} hari.`);
          return; // Hentikan proses submit
        }
        
        if (endDate < startDate) {
          alert("⚠️ Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
          return;
        }
      }
    }

    setIsSubmitting(true);
    const result = await submitReservasi(formData);

    if (result && result.success) {
      router.push('/dashboard');
    } else {
      alert(result?.message || "Gagal mengirim permohonan.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 transition-colors duration-300">
      
      <input type="hidden" name="alat_id" value={alat.id} />
      <input type="hidden" name="tanggal" value={localDateStr} />

      {tidakPunyaHost && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl text-sm font-bold border border-rose-200 dark:border-rose-900/40 flex gap-3 items-start transition-colors duration-300">
          <span className="text-lg">⚠️</span>
          <p className="leading-relaxed">
            Anda belum dihubungkan dengan <strong>Host Pendamping</strong>. Silakan hubungi Admin Lab untuk menetapkan Host Anda sebelum dapat mereservasi instrumen.
          </p>
        </div>
      )}

      {alat.wajib_acc_admin && (
        <div className="p-4 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 rounded-xl text-xs flex items-center gap-3 transition-colors duration-300">
          <span className="text-lg">ℹ️</span>
          <span><strong>Alur Persetujuan:</strong> Penggunaan instrumen ini wajib mendapat persetujuan Admin Lab meskipun telah di-ACC oleh pembimbing Anda.</span>
        </div>
      )}

      {alat.bisa_digunakan_bersama && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 rounded-xl text-xs flex items-center gap-3 transition-colors duration-300">
          <span className="text-lg">💡</span>
          <span><strong>Informasi:</strong> Instrumen ini dapat digunakan bersamaan oleh beberapa periset. Memilih slot waktu yang sudah terisi oleh orang lain diperbolehkan.</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Tanggal Mulai</label>
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl font-bold text-slate-700 dark:text-slate-300 transition-colors duration-300">
            {tanggalObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
        
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Host Pendamping</label>
          <div className={`px-4 py-3 border rounded-xl font-bold transition-colors duration-300 ${
            tidakPunyaHost 
              ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 text-rose-500 dark:text-rose-400' 
              : 'bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/40 text-blue-700 dark:text-blue-400'
          }`}>
            {user.tipe_user === 'Internal' ? 'Mandiri (Internal BRIN)' : user.host?.nama_lengkap || 'Belum Ditentukan'}
          </div>
        </div>

        {/* =========================================================================
            FITUR BARU: PANEL PENGAJUAN MULTI-HARI
            ========================================================================= */}
        {alat.izin_multihari && (
          <div className="col-span-2 bg-purple-50/50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/30 rounded-2xl p-5 transition-colors duration-300">
            <label className="flex items-start gap-3 cursor-pointer group mb-4">
              <div className="relative flex items-center pt-0.5">
                <input
                  type="checkbox"
                  name="is_multihari"
                  checked={isMultiHari}
                  onChange={(e) => setIsMultiHari(e.target.checked)}
                  className="w-5 h-5 rounded border-purple-300 dark:border-purple-600 text-purple-600 focus:ring-purple-600 dark:bg-slate-900 cursor-pointer"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-purple-800 dark:text-purple-300 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Pengujian Berkelanjutan (Multi-hari)</span>
                <span className="text-[11px] text-purple-600/80 dark:text-purple-400/80 mt-1 transition-colors">
                  Centang opsi ini jika Anda membutuhkan instrumen beroperasi selama beberapa hari berturut-turut. Maksimal: <strong>{alat.maksimal_hari_reservasi} hari</strong>.
                </span>
              </div>
            </label>

            {isMultiHari && (
              <div className="ml-8 animate-in fade-in slide-in-from-top-2 duration-300">
                 <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Pilih Tanggal Selesai</label>
                 <input
                    type="date"
                    name="tanggal_akhir_multihari"
                    required={isMultiHari}
                    min={localDateStr}
                    className="w-full md:w-1/2 px-4 py-2.5 rounded-xl border border-purple-200 dark:border-purple-800/50 focus:ring-2 focus:ring-purple-500 outline-none font-bold bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300"
                 />
                 <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-medium">
                   *Sistem akan otomatis memecah pengajuan menjadi jadwal harian (Senin-Minggu). Pastikan alat tidak memerlukan pengawasan secara khusus jika melewati hari libur (Sabtu-Minggu).
                 </p>
              </div>
            )}
          </div>
        )}

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">
            {isMultiHari ? 'Jam Mulai (Hari Ke-1)' : 'Jam Mulai'}
          </label>
          <input 
            type="time" 
            name="waktu_mulai_rencana" 
            required 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none font-bold bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300" 
          />
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">
            {isMultiHari ? 'Jam Selesai (Hari Terakhir)' : 'Jam Selesai'}
          </label>
          <input 
            type="time" 
            name="waktu_selesai_rencana" 
            required 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none font-bold bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300" 
          />
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Detail Penggunaan</label>
          <textarea 
            name="tujuan_riset" 
            required 
            rows={4} 
            placeholder="Tulis detail penggunaan: jumlah sampel, massa, suhu, parameter alat lainnya, atau catatan penting lainnya..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all duration-300 resize-none"
          ></textarea>
        </div>
      </div>

      <div className="pt-4">
        <button 
          type="submit" 
          disabled={isSubmitting || tidakPunyaHost}
          className="w-full bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-200 dark:shadow-none transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? 'Mengecek Jadwal & Memproses...' : 'Kirim Permohonan Reservasi'}
        </button>
        
        {!alat.bisa_digunakan_bersama && (
          <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 mt-4 px-6 transition-colors">
            Sistem akan menolak secara otomatis jika terdapat bentrok jadwal dengan periset lain.
          </p>
        )}
      </div>
    </form>
  );
}