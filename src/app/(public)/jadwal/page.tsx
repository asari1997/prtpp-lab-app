// src/app/jadwal/page.tsx
import { createClient } from '../../../lib/supabase/server';
import Link from 'next/link';

export const revalidate = 0; // Agar halaman ini selalu mengambil data terbaru (dinamis)

export default async function JadwalPublikPage() {
  const supabase = await createClient();

  // Ambil tanggal hari ini jam 00:00:00 untuk memfilter jadwal yang sudah lewat
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Ambil data jadwal yang sudah disetujui/berjalan
  const { data: jadwal } = await supabase
    .from('jadwal_reservasi')
    .select(`
      id,
      waktu_mulai_rencana,
      waktu_selesai_rencana,
      status_reservasi,
      profiles!user_id ( nama_lengkap, instansi ),
      katalog_alat ( nama_alat, lokasi )
    `)
    .in('status_reservasi', ['Disetujui', 'Sedang Berjalan'])
    .gte('waktu_mulai_rencana', startOfToday.toISOString())
    .order('waktu_mulai_rencana', { ascending: true });

  // Fungsi pengelompokan berdasarkan Tanggal
  const groupedJadwal = (jadwal || []).reduce((acc: any, curr: any) => {
    const dateObj = new Date(curr.waktu_mulai_rencana);
    const dateKey = dateObj.toLocaleDateString('id-ID', { 
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
    });
    
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(curr);
    return acc;
  }, {});

  const formatJam = (iso: string) => {
    return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Jadwal Instrumen</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">
              Pantau ketersediaan alat laboratorium PRTPP. Hanya jadwal yang disetujui yang tampil di sini.
            </p>
          </div>
          <Link 
            href="/" 
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white px-6 py-3 rounded-full font-bold text-sm shadow-md transition-all duration-300"
          >
            + Buat Reservasi Baru
          </Link>
        </div>

        {/* List Jadwal */}
        {Object.keys(groupedJadwal).length > 0 ? (
          <div className="space-y-8">
            {Object.keys(groupedJadwal).map((tanggal) => (
              <div key={tanggal} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
                {/* Header Tanggal */}
                <div className="bg-slate-100/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 px-6 py-4 transition-colors">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{tanggal}</h2>
                </div>
                
                {/* Daftar Jadwal di Tanggal Tersebut */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors">
                  {groupedJadwal[tanggal].map((item: any) => (
                    <div key={item.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-300">
                      
                      <div className="flex items-start gap-4">
                        {/* Waktu Blok */}
                        <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-4 py-2 rounded-xl text-center min-w-[120px] border border-blue-100 dark:border-blue-900/50 transition-colors">
                          <p className="text-sm font-extrabold">{formatJam(item.waktu_mulai_rencana)}</p>
                          <p className="text-xs font-medium text-blue-500 dark:text-blue-300/80 mt-0.5">s/d {formatJam(item.waktu_selesai_rencana)}</p>
                        </div>
                        
                        {/* Detail Alat & Pengguna */}
                        <div>
                          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 transition-colors">{item.katalog_alat?.nama_alat}</h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mb-1 transition-colors">📍 {item.katalog_alat?.lokasi}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md transition-colors">
                              👤 {item.profiles?.nama_lengkap}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider transition-colors">
                              {item.profiles?.instansi}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="mt-2 md:mt-0">
                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold border inline-block transition-colors ${
                          item.status_reservasi === 'Sedang Berjalan' 
                            ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50 animate-pulse' 
                            : 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50'
                        }`}>
                          {item.status_reservasi}
                        </span>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
              <svg className="w-8 h-8 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 transition-colors">Belum Ada Jadwal</h3>
            <p className="text-slate-500 dark:text-slate-400 transition-colors">Tidak ada jadwal penggunaan instrumen untuk hari ini dan seterusnya.</p>
          </div>
        )}
      </div>
    </div>
  );
}