'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitReservasi } from '../../../lib/actions/reservasi';

export default function FormReservasi({ alat, user, tanggalPilihanStr }: any) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const tanggalObj = new Date(tanggalPilihanStr);

  // Ekstrak YYYY-MM-DD menggunakan waktu lokal (Bebas dari pergeseran UTC)
  const year = tanggalObj.getFullYear();
  const month = String(tanggalObj.getMonth() + 1).padStart(2, '0');
  const day = String(tanggalObj.getDate()).padStart(2, '0');
  const localDateStr = `${year}-${month}-${day}`;

  // LOGIKA FAILSAFE: Deteksi apakah user eksternal ini tidak punya Host
  const isEksternal = user.tipe_user !== 'Internal';
  const tidakPunyaHost = isEksternal && !user.host_id;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Cegah submit paksa jika tidak punya host
    if (tidakPunyaHost) return;

    setIsSubmitting(true);

    // Karena kita memakai <input type="hidden"> di bawah, 
    // semua data alat_id dan tanggal otomatis masuk ke dalam formData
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
    <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      
      {/* INPUT TERSEMBUNYI (Diadopsi dari gaya Form Lama) */}
      <input type="hidden" name="alat_id" value={alat.id} />
      <input type="hidden" name="tanggal" value={localDateStr} />

      {/* PERINGATAN JIKA TIDAK PUNYA HOST */}
      {tidakPunyaHost && (
        <div className="p-4 bg-rose-50 text-rose-600 rounded-xl text-sm font-bold border border-rose-200 flex gap-3 items-start">
          <span className="text-lg">⚠️</span>
          <p className="leading-relaxed">
            Anda belum dihubungkan dengan <strong>Host Pendamping</strong>. Silakan hubungi Admin Lab untuk menetapkan Host Anda sebelum dapat mereservasi instrumen.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Tanggal Penggunaan</label>
          <div className="px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-700">
            {tanggalObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
        
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Host Pendamping</label>
          <div className={`px-4 py-3 border rounded-xl font-bold ${tidakPunyaHost ? 'bg-rose-50 border-rose-200 text-rose-500' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
            {user.tipe_user === 'Internal' ? 'Mandiri (Internal BRIN)' : user.host?.nama_lengkap || 'Belum Ditentukan'}
          </div>
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Jam Mulai</label>
          <input type="time" name="waktu_mulai_rencana" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none font-bold" />
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Jam Selesai</label>
          <input type="time" name="waktu_selesai_rencana" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none font-bold" />
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Tujuan Penggunaan & Judul Riset</label>
          <textarea 
            name="tujuan_riset" 
            required 
            rows={4} 
            placeholder="Contoh: Analisis kadar amonia pada sampel limbah cair industri pangan..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition"
          ></textarea>
        </div>
      </div>

      <div className="pt-4">
        {/* Tombol dimatikan (disabled) jika user eksternal tidak punya host */}
        <button 
          type="submit" 
          disabled={isSubmitting || tidakPunyaHost}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Mengecek Jadwal & Memproses...' : 'Kirim Permohonan Reservasi'}
        </button>
        <p className="text-[10px] text-center text-slate-400 mt-4 px-6">
          Sistem akan menolak secara otomatis jika terdapat bentrok jadwal dengan peneliti lain.
        </p>
      </div>
    </form>
  );
}