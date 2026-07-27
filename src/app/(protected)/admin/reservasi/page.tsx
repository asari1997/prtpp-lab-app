// src/app/(protected)/admin/reservasi/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ActionButtons from './ActionButtons';
import DetailReservasiModal from './DetailReservasiModal'; // 1. Import komponen modal

export const dynamic = 'force-dynamic';

export default async function AdminReservasiPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Ambil parameter filter dari URL
  const searchParams = await props.searchParams;
  const filterLokasi = searchParams?.lokasi || '';

  // 3. Modifikasi Kueri: Tambahkan 'created_at' dan 'lokasi'
  let query = supabase
    .from('jadwal_reservasi')
    .select(`
      id,
      created_at,
      waktu_mulai_rencana,
      waktu_selesai_rencana,
      status_reservasi,
      persetujuan_host,
      tujuan_riset,
      profiles!user_id ( nama_lengkap, instansi, tipe_user, poin_disiplin ), 
      katalog_alat!inner ( nama_alat, wajib_acc_admin, lokasi )
    `)
    .order('created_at', { ascending: false });

  // 4. Terapkan filter jika ada
  if (filterLokasi) {
    query = query.eq('katalog_alat.lokasi', filterLokasi);
  }

  const { data: allReservasi, error } = await query;

  if (error) {
    console.error("🚨 ERROR SUPABASE RESERVASI:", error.message);
  }

  const reservasi = allReservasi ?? [];

  // 5. Ambil daftar lokasi unik untuk opsi dropdown filter
  const { data: alatData } = await supabase.from('katalog_alat').select('lokasi');
  const uniqueLokasi = Array.from(new Set(alatData?.map(a => a.lokasi).filter(Boolean))).sort();

  const reservasiTersortir = [...reservasi].sort((a, b) => {
    const bobotA = a.status_reservasi === 'Menunggu Persetujuan' ? 0 : 1;
    const bobotB = b.status_reservasi === 'Menunggu Persetujuan' ? 0 : 1;

    if (bobotA !== bobotB) {
      return bobotA - bobotB;
    }

    const waktuA = a.waktu_mulai_rencana ? new Date(a.waktu_mulai_rencana).getTime() : 0;
    const waktuB = b.waktu_mulai_rencana ? new Date(b.waktu_mulai_rencana).getTime() : 0;
    return waktuB - waktuA; 
  });

  const formatTglLengkap = (tglMulai: string, tglSelesai: string) => {
    const mulai = new Date(tglMulai);
    const selesai = new Date(tglSelesai);

    const tanggal = mulai.toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric'
    });

    const jamMulai = mulai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const jamSelesai = selesai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    return { tanggal, rentangWaktu: `${jamMulai} - ${jamSelesai}` };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Manajemen Reservasi</h1>
          <p className="text-slate-500 dark:text-slate-400 transition-colors">Tinjau dan setujui pengajuan alat dari periset secara real-time.</p>
        </div>

        {/* 6. Form Filter Lokasi */}
        <form method="GET" action="/admin/reservasi" className="flex items-center gap-2 w-full md:w-auto">
          <select 
            name="lokasi" 
            defaultValue={filterLokasi} 
            /* onChange dihapus karena ini Server Component */
            className="w-full md:w-64 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <option value="">Semua Lokasi Lab</option>
            {uniqueLokasi.map(loc => (
              <option key={loc as string} value={loc as string}>{loc as string}</option>
            ))}
          </select>
          
          {/* Tambahkan Tombol Submit Manual */}
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-colors">
            Filter
          </button>

          {filterLokasi && (
            <Link href="/admin/reservasi" className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center" title="Hapus Filter">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </Link>
          )}
        </form>
      </div>

      {reservasiTersortir.length > 0 ? (
        <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 transition-colors">
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">Periset</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">Instrumen</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">Jadwal Rencana</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">Status</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center transition-colors min-w-[120px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors">
              {reservasiTersortir.map((item: any) => {
                const poinPemohon = item.profiles?.poin_disiplin ?? 100;
                const isReputasiRendah = poinPemohon < 60;

                return (
                  <tr 
                    key={item.id} 
                    className={`transition-colors duration-300 ${
                      item.status_reservasi === 'Menunggu Persetujuan' 
                        ? 'bg-amber-50/30 dark:bg-amber-900/10 hover:bg-amber-50/60 dark:hover:bg-amber-900/20' 
                        : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="p-5">
                      <p className="font-bold text-slate-800 dark:text-slate-100 transition-colors flex items-center gap-2">
                        {item.profiles?.nama_lengkap}
                        {isReputasiRendah && (
                          <span title={`Poin: ${poinPemohon}/100. Periset ini kehilangan hak Auto-ACC.`} className="bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400 text-[9px] font-black px-1.5 py-0.5 rounded cursor-help">
                            ⚠️ Reputasi &lt; 60
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded inline-block mt-1 transition-colors">
                        {item.profiles?.instansi}
                      </p>
                    </td>
                    <td className="p-5 font-medium text-slate-700 dark:text-slate-300 transition-colors">
                      {item.katalog_alat?.nama_alat}
                      <p className="text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">{item.katalog_alat?.lokasi}</p>
                      {item.katalog_alat?.wajib_acc_admin && (
                         <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 text-[9px] font-bold rounded uppercase mt-1 inline-block">Wajib ACC</span>
                      )}
                    </td>
                    <td className="p-5">
                      {(() => {
                        const { tanggal, rentangWaktu } = formatTglLengkap(item.waktu_mulai_rencana, item.waktu_selesai_rencana);
                        return (
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 transition-colors">{tanggal}</span>
                            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md inline-block w-fit mt-1 transition-colors">
                              {rentangWaktu}
                            </span>
                          </div>
                        );
                      })()}
                    </td>

                    <td className="p-5">
                      {item.persetujuan_host === 'Menunggu' ? (
                        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50 w-max transition-colors">
                          <span className="animate-pulse">⏳</span> Menunggu ACC Host
                        </span>
                      ) : (
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold border inline-block transition-colors ${
                          item.status_reservasi === 'Menunggu Persetujuan' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' : 
                          item.status_reservasi === 'Disetujui' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/50' : 
                          item.status_reservasi === 'Sedang Berjalan' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50' :
                          item.status_reservasi === 'Selesai' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50' : 
                          item.status_reservasi === 'Ditolak' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50' : 
                          'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}>
                          {item.status_reservasi}
                        </span>
                      )}
                    </td>

                    <td className="p-5 text-center">
                      {item.persetujuan_host === 'Menunggu' ? (
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase italic transition-colors">Tertahan di Host</span>
                          {/* 7. Tombol Detail */}
                          <DetailReservasiModal item={item} />
                        </div>
                      ) : item.status_reservasi === 'Menunggu Persetujuan' ? (
                        <div className="flex flex-col">
                          <ActionButtons reservasiId={item.id} />
                          {/* 7. Tombol Detail */}
                          <DetailReservasiModal item={item} />
                        </div>
                      ) : (
                        <div className="text-center flex flex-col items-center">
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">Selesai Diproses</span>
                          {/* 7. Tombol Detail */}
                          <DetailReservasiModal item={item} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Belum ada antrean reservasi masuk.</p>
        </div>
      )}
    </div>
  );
}