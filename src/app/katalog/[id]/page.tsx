// src/app/katalog/[id]/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Calendar from '../../../components/reservasi/Calendar';
import InstantReserveButton from '../../../components/reservasi/InstantReserveButton';

export default async function AlatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;

  // 1. Ambil Data Alat
  const { data: alat } = await supabase.from('katalog_alat').select('*').eq('id', id).single();
  if (!alat) notFound();

  // 2. Cek Sesi menggunakan getUser() untuk keamanan maksimal
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  const isLoggedIn = !!user && !authError;
  let isInternal = false;

  if (isLoggedIn && user) {
    const { data: profile } = await supabase.from('profiles').select('tipe_user').eq('id', user.id).single();
    isInternal = profile?.tipe_user === 'Internal';
  }

  // 3. Ambil Data Reservasi Real
  const { data: reservasi } = await supabase
    .from('jadwal_reservasi')
    .select('id, waktu_mulai_rencana, waktu_selesai_rencana, status_reservasi')
    .eq('alat_id', id)
    .in('status_reservasi', ['Menunggu Persetujuan', 'Disetujui', 'Sedang Berjalan']);

  // =====================================================================
  // 4. LOGIKA BARU: Unrolling Tanggal Multi-Hari (Waktu Spesifik)
  // Menghitung jam secara proporsional untuk hari pertama, tengah, akhir
  // =====================================================================
  const bookedDatesSet = new Set<string>();
  const unrolledReservations: any[] = [];

  // Fungsi helper: Memastikan tanggal yang diambil adalah tanggal WIB, bukan UTC
  const getWIBDateString = (isoString: string) => {
    const d = new Date(isoString);
    const wibTime = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const yyyy = wibTime.getFullYear();
    const mm = String(wibTime.getMonth() + 1).padStart(2, '0');
    const dd = String(wibTime.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  if (reservasi) {
    reservasi.forEach(r => {
      if (!r.waktu_mulai_rencana) return; // Wajib ada tanggal mulai

      // Ekstrak YYYY-MM-DD langsung dari string ke zona WIB
      const startStr = getWIBDateString(r.waktu_mulai_rencana);
      const endStr = r.waktu_selesai_rencana ? getWIBDateString(r.waktu_selesai_rencana) : startStr;

      // Parse ke UTC Midnight murni HANYA untuk kebutuhan patokan looping (While)
      const startDate = new Date(`${startStr}T00:00:00Z`);
      const endDate = new Date(`${endStr}T00:00:00Z`);

      // Keamanan: Jika salah input (selesai < mulai), samakan saja
      if (endDate < startDate) endDate.setTime(startDate.getTime());

      let currentDate = new Date(startDate);
      
      // Looping dari hari mulai sampai hari selesai
      while (currentDate <= endDate) {
        const dateString = currentDate.toISOString().split('T')[0]; 
        
        // Tambahkan ke daftar tanggal yang diblokir (disable DatePicker)
        bookedDatesSet.add(dateString);
        
        let newWaktuMulai = r.waktu_mulai_rencana;
        let newWaktuSelesai = r.waktu_selesai_rencana;

        // Jika reservasi melewati lebih dari 1 hari
        if (startStr !== endStr) {
          if (dateString === startStr) {
            // HARI PERTAMA: Waktu asli s/d 23:59 WIB
            newWaktuMulai = r.waktu_mulai_rencana;
            newWaktuSelesai = `${dateString}T23:59:59+07:00`;
          } else if (dateString === endStr) {
            // HARI TERAKHIR: 00:00 WIB s/d Waktu asli
            newWaktuMulai = `${dateString}T00:00:00+07:00`;
            newWaktuSelesai = r.waktu_selesai_rencana;
          } else {
            // HARI TENGAH: Full Booked (00:00 s/d 23:59 WIB)
            newWaktuMulai = `${dateString}T00:00:00+07:00`;
            newWaktuSelesai = `${dateString}T23:59:59+07:00`;
          }
        }

        // Duplikasi objek reservasi untuk CHIP kalender di setiap harinya
        unrolledReservations.push({
          ...r,
          waktu_mulai_rencana: newWaktuMulai,
          waktu_selesai_rencana: newWaktuSelesai,
          waktu_mulai_asli: r.waktu_mulai_rencana,     // Backup data murni
          waktu_selesai_asli: r.waktu_selesai_rencana  // Backup data murni
        });

        // Maju 1 hari
        currentDate.setUTCDate(currentDate.getUTCDate() + 1);
      }
    });
  }

  const bookedDates = Array.from(bookedDatesSet);
  const allReservations = unrolledReservations;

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
            
            {/* CEK LOGIKA TANPA BOOKING */}
            {alat.is_tanpa_booking ? (
              
              // TAMPILAN UNTUK ALAT BEBAS BOOKING
              <div className="text-center space-y-4 py-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                </div>
                <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">Alat Siap Pakai</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Alat ini tidak memerlukan reservasi jadwal. Anda bisa langsung menambahkannya ke Dasbor untuk digunakan saat ini juga.
                </p>
                
                {/* 
                  Di sini Anda bisa memanggil Client Component yang berisi tombol 
                  untuk mengeksekusi action `buatReservasiInstan` di atas.
                */}
                <InstantReserveButton alatId={alat.id} isLoggedIn={isLoggedIn} />
              </div>

            ) : (

              // TAMPILAN KALENDER NORMAL UNTUK ALAT BIASA
              <>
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
              </>
            )}

            {!isInternal && !alat.is_tanpa_booking && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
                 <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-100 dark:border-amber-900/40 transition-colors duration-300">
                    <span className="text-lg">⚠️</span>
                    <p className="text-[11px] text-amber-800 dark:text-amber-400 leading-tight font-medium transition-colors">
                      Pastikan Anda telah berkonsultasi dengan <strong className="font-black text-amber-900 dark:text-amber-300">Host Periset</strong> sebelum mengajukan reservasi untuk koordinasi teknis.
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