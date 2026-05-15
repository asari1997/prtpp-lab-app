// src/app/jadwal/page.tsx
import { createClient } from '../../../lib/supabase/server'; // Sesuaikan jumlah ../ dengan struktur folder Anda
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
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-5xl mx-auto px-4">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Jadwal Instrumen</h1>
            <p className="text-slate-500 mt-2">
              Pantau ketersediaan alat laboratorium PRTPP. Hanya jadwal yang disetujui yang tampil di sini.
            </p>
          </div>
          <Link 
            href="/" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full font-bold text-sm shadow-md transition"
          >
            + Buat Reservasi Baru
          </Link>
        </div>

        {Object.keys(groupedJadwal).length > 0 ? (
          <div className="space-y-8">
            {Object.keys(groupedJadwal).map((tanggal) => (
              <div key={tanggal} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                {/* Header Tanggal */}
                <div className="bg-slate-100/50 border-b border-slate-200 px-6 py-4">
                  <h2 className="text-lg font-bold text-slate-800">{tanggal}</h2>
                </div>
                
                {/* Daftar Jadwal di Tanggal Tersebut */}
                <div className="divide-y divide-slate-100">
                  {groupedJadwal[tanggal].map((item: any) => (
                    <div key={item.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition">
                      
                      <div className="flex items-start gap-4">
                        {/* Waktu Blok */}
                        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl text-center min-w-[120px] border border-blue-100">
                          <p className="text-sm font-extrabold">{formatJam(item.waktu_mulai_rencana)}</p>
                          <p className="text-xs font-medium text-blue-500">s/d {formatJam(item.waktu_selesai_rencana)}</p>
                        </div>
                        
                        {/* Detail Alat & Pengguna */}
                        <div>
                          <h3 className="text-base font-bold text-slate-800">{item.katalog_alat?.nama_alat}</h3>
                          <p className="text-sm text-slate-500 mb-1">📍 {item.katalog_alat?.lokasi}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                              👤 {item.profiles?.nama_lengkap}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                              {item.profiles?.instansi}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status */}
                      <div>
                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold border inline-block ${
                          item.status_reservasi === 'Sedang Berjalan' 
                            ? 'bg-amber-50 text-amber-600 border-amber-200 animate-pulse' 
                            : 'bg-green-50 text-green-600 border-green-200'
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
          <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-slate-300">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">Belum Ada Jadwal</h3>
            <p className="text-slate-500">Tidak ada jadwal penggunaan instrumen untuk hari ini dan seterusnya.</p>
          </div>
        )}
      </div>
    </div>
  );
}