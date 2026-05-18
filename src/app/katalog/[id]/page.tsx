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

  // 3. Ambil Data Reservasi Real
  const { data: reservasi } = await supabase
    .from('jadwal_reservasi')
    .select('id, waktu_mulai_rencana, waktu_selesai_rencana, status_reservasi')
    .eq('alat_id', id)
    .in('status_reservasi', ['Menunggu Persetujuan', 'Disetujui']);

  const allReservations = reservasi || [];

  // Format tanggal ke YYYY-MM-DD agar mudah dicocokkan di Kalender
  const bookedDates = reservasi?.map(r => {
    if (!r.waktu_mulai_rencana) return null;
    const d = new Date(r.waktu_mulai_rencana);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }).filter(Boolean) as string[] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-10 pb-24 transition-colors duration-300">
      {/* Breadcrumb */}
      <nav className="flex text-[11px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-bold mb-6 transition-colors">
        <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Katalog</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600 dark:text-slate-300 truncate transition-colors">{alat.nama_alat}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* KOLOM KIRI: Detail Informasi */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
            <div className="aspect-video bg-slate-50 dark:bg-slate-950 relative flex items-center justify-center border-b border-slate-100 dark:border-slate-800/60 transition-colors">
              {alat.spesifikasi?.gambar ? (
                <img src={alat.spesifikasi.gambar} alt={alat.nama_alat} className="w-full h-full object-cover" />
              ) : (
                <div className="text-slate-300 dark:text-slate-700 transition-colors">
                  <svg className="w-16 h-16 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                </div>
              )}
            </div>
            
            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md text-[10px] font-black uppercase tracking-wider transition-colors">{alat.kategori}</span>
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border transition-colors ${
                  alat.status_operasional === 'Tersedia' 
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40' 
                    : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40'
                }`}>
                  {alat.status_operasional}
                </span>
              </div>
              
              <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-2 transition-colors">{alat.nama_alat}</h1>
              
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-sm font-bold transition-colors">
                <svg className="w-4 h-4 text-blue-500 dark:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                <span>{alat.lokasi}</span>
              </div>
            </div>
          </div>

          {alat.spesifikasi?.spekKunci?.label && (
            <div className="bg-blue-600 dark:bg-blue-600 rounded-2xl p-6 text-white flex justify-between items-center shadow-lg shadow-blue-100 dark:shadow-none transition-all">
              <div className="text-[11px] font-black uppercase tracking-widest opacity-80">{alat.spesifikasi.spekKunci.label}</div>
              <div className="text-xl font-black">{alat.spesifikasi.spekKunci.value}</div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-4 transition-colors duration-300">
            <h3 className="text-sm font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">Deskripsi Teknis</h3>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm md:text-base whitespace-pre-wrap transition-colors">
              {alat.spesifikasi?.desc || 'Tidak ada deskripsi tambahan.'}
            </p>
          </div>
        </div>

        {/* KOLOM KANAN: Jadwal & Reservasi */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-blue-600/20 dark:border-blue-500/20 p-6 md:p-8 shadow-xl dark:shadow-none space-y-6 transition-colors duration-300">
            <div>
              <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 transition-colors">Cek Ketersediaan</h2>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-wider transition-colors">Pilih tanggal penggunaan alat</p>
            </div>

            <Calendar 
              alatId={alat.id} 
              statusAlat={alat.status_operasional} 
              isLoggedIn={isLoggedIn} 
              bookedDates={bookedDates} 
              allReservations={allReservations}
            />
            
            {!isInternal && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
                 <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-100 dark:border-amber-900/40 transition-colors duration-300">
                    <span className="text-lg">⚠️</span>
                    <p className="text-[11px] text-amber-800 dark:text-amber-400 leading-tight font-medium transition-colors">
                      Pastikan Anda telah berkonsultasi dengan <strong className="font-black text-amber-900 dark:text-amber-300">Host Peneliti</strong> sebelum mengajukan reservasi untuk koordinasi teknis.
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