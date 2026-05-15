// src/app/reservasi/buat/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import FormReservasi from './FormReservasi';

export default async function BuatReservasiPage({
  searchParams,
}: {
  searchParams: { alatId?: string; date?: string };
}) {
  const supabase = await createClient();
  const { alatId, date } = await searchParams;

  if (!alatId || !date) redirect('/');

  // 1. Cek Sesi
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?callback=/reservasi/buat?alatId=${alatId}&date=${date}`);

  // 2. Ambil Data Alat & Profil User
  const [alatRes, profileRes] = await Promise.all([
    supabase.from('katalog_alat').select('*').eq('id', alatId).single(),
    supabase.from('profiles').select('*, host:host_id(nama_lengkap)').eq('id', user.id).single()
  ]);

  if (!alatRes.data) notFound();
  const alat = alatRes.data;
  const profil = profileRes.data;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 pb-32">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Finalisasi Reservasi</h1>
        <p className="text-slate-500 mt-1 font-medium">Lengkapi rincian waktu dan tujuan penggunaan instrumen.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Ringkasan Instrumen */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-2">Instrumen Pilihan</p>
            <h3 className="font-bold text-slate-800 leading-tight mb-4">{alat.nama_alat}</h3>
            <div className="aspect-video bg-slate-50 rounded-xl overflow-hidden mb-4 border border-slate-100">
              {alat.spesifikasi?.gambar && <img src={alat.spesifikasi.gambar} className="w-full h-full object-cover" />}
            </div>
            <div className="text-[11px] text-slate-500 space-y-1">
              <p>📍 {alat.lokasi}</p>
              <p>🏷️ {alat.kategori}</p>
            </div>
          </div>

          <div className="bg-slate-800 p-6 rounded-3xl text-white shadow-lg shadow-slate-200">
            <p className="text-[10px] font-black opacity-60 uppercase tracking-widest mb-1">Identitas Pemohon</p>
            <p className="font-bold text-sm">{profil?.nama_lengkap}</p>
            <p className="text-[11px] opacity-70">{profil?.tipe_user} • {profil?.instansi}</p>
          </div>
        </div>

        {/* Formulir Utama */}
        <div className="lg:col-span-2">
          <FormReservasi 
            alat={alat} 
            user={profil} 
            tanggalPilihanStr={date} 
          />
        </div>
      </div>
    </div>
  );
}