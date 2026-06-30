// src/app/reservasi/buat/FormReservasi.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitReservasi } from '../../../lib/actions/reservasi';

export default function FormReservasi({ alat, user, tanggalPilihanStr }: any) {
  const [isSubmitting, setIsSubmitting] = useState(false);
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

    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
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

      {/* =========================================================================
          PERBAIKAN: Kotak Peringatan/Informasi Status Alat
          ========================================================================= */}
      {alat.wajib_acc_admin && (
        <div className="p-4 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 rounded-xl text-xs flex items-center gap-3 transition-colors duration-300">
          <span className="text-lg">ℹ️</span>
          <span><strong>Alur Persetujuan:</strong> Penggunaan instrumen ini wajib mendapat persetujuan Admin Lab meskipun telah di-ACC oleh pembimbing Anda.</span>
        </div>
      )}

      {alat.bisa_digunakan_bersama && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 rounded-xl text-xs flex items-center gap-3 transition-colors duration-300">
          <span className="text-lg">💡</span>
          <span><strong>Informasi:</strong> Instrumen ini dapat digunakan bersamaan oleh beberapa peneliti. Memilih slot waktu yang sudah terisi oleh orang lain diperbolehkan.</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Tanggal Penggunaan</label>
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

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Jam Mulai</label>
          <input 
            type="time" 
            name="waktu_mulai_rencana" 
            required 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none font-bold bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300" 
          />
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Jam Selesai</label>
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
        
        {/* PERBAIKAN: Sembunyikan teks penolakan sistem bentrok otomatis jika bisa digunakan bersama */}
        {!alat.bisa_digunakan_bersama && (
          <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 mt-4 px-6 transition-colors">
            Sistem akan menolak secara otomatis jika terdapat bentrok jadwal dengan peneliti lain.
          </p>
        )}
      </div>
    </form>
  );
}