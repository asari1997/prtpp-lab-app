// src/app/katalog/[id]/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Calendar from '../../../components/reservasi/Calendar';

export default async function AlatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;

  // 1. Ambil Data Alat
  const { data: alat } = await supabase.from('katalog_alat').select('*').eq('id', id).single();
  if (!alat) notFound();

  // 2. Cek Sesi dan Tipe Profil Pengguna
  const { data: { session } } = await supabase.auth.getSession();
  const isLoggedIn = !!session;
  let isInternal = false;

  if (isLoggedIn) {
    const { data: profile } = await supabase.from('profiles').select('tipe_user').eq('id', session.user.id).single();
    isInternal = profile?.tipe_user === 'Internal';
  }

  // 3. Ambil Data Reservasi Nyata (Lengkap dengan Jam)
  const { data: reservasi } = await supabase
    .from('jadwal_reservasi')
    .select('id, waktu_mulai_rencana, waktu_selesai_rencana, status_reservasi')
    .eq('alat_id', id)
    .in('status_reservasi', ['Menunggu Persetujuan', 'Disetujui']);

  // Kirim data mentah ke Kalender agar bisa diolah secara dinamis
  const allReservations = reservasi || [];

  // Format tanggal ke YYYY-MM-DD agar mudah dicocokkan di Kalender
  const bookedDates = reservasi?.map(r => {
    if (!r.waktu_mulai_rencana) return null;
    const d = new Date(r.waktu_mulai_rencana);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }).filter(Boolean) as string[] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-10 pb-24">
      {/* Breadcrumb */}
      <nav className="flex text-[11px] uppercase tracking-widest text-slate-400 font-bold mb-6">
        <Link href="/" className="hover:text-blue-600 transition">Katalog</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600 truncate">{alat.nama_alat}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* KOLOM KIRI: Detail Informasi */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="aspect-video bg-slate-50 relative flex items-center justify-center border-b border-slate-100">
              {alat.spesifikasi?.gambar ? (
                <img src={alat.spesifikasi.gambar} alt={alat.nama_alat} className="w-full h-full object-cover" />
              ) : (
                <div className="text-slate-300">
                  <svg className="w-16 h-16 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                </div>
              )}
            </div>
            
            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="px-2.5 py-1 bg-slate-100 text-slate-500 rounded-md text-[10px] font-black uppercase tracking-wider">{alat.kategori}</span>
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                  alat.status_operasional === 'Tersedia' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}>
                  {alat.status_operasional}
                </span>
              </div>
              
              <h1 className="text-2xl font-black text-slate-800 mb-2">{alat.nama_alat}</h1>
              
              <div className="flex items-center gap-1.5 text-slate-500 text-sm font-bold">
                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                <span>{alat.lokasi}</span>
              </div>
            </div>
          </div>

          {alat.spesifikasi?.spekKunci?.label && (
            <div className="bg-blue-600 rounded-2xl p-6 text-white flex justify-between items-center shadow-lg shadow-blue-100">
              <div className="text-[11px] font-black uppercase tracking-widest opacity-80">{alat.spesifikasi.spekKunci.label}</div>
              <div className="text-xl font-black">{alat.spesifikasi.spekKunci.value}</div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Deskripsi Teknis</h3>
            <p className="text-slate-600 leading-relaxed text-sm md:text-base whitespace-pre-wrap">
              {alat.spesifikasi?.desc || 'Tidak ada deskripsi tambahan.'}
            </p>
          </div>
        </div>

        {/* KOLOM KANAN: Jadwal & Reservasi */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="bg-white rounded-3xl border-2 border-blue-600/20 p-6 md:p-8 shadow-xl shadow-blue-900/5 space-y-6">
            <div>
              <h2 className="text-xl font-black text-slate-800">Cek Ketersediaan</h2>
              <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">Pilih tanggal penggunaan alat</p>
            </div>

            {/* OPER DATA BOOKING KE KALENDER */}
            <Calendar 
              alatId={alat.id} 
              statusAlat={alat.status_operasional} 
              isLoggedIn={isLoggedIn} 
              bookedDates={bookedDates} 
              allReservations={allReservations}
            />
            
            {/* PESAN WARNING HANYA MUNCUL JIKA BUKAN INTERNAL */}
            {!isInternal && (
              <div className="pt-4 border-t border-slate-100">
                 <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                    <span className="text-lg">⚠️</span>
                    <p className="text-[11px] text-amber-800 leading-tight font-medium">
                      Pastikan Anda telah berkonsultasi dengan <strong className="font-black">Host Peneliti</strong> sebelum mengajukan reservasi untuk koordinasi teknis.
                    </p>
                 </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}