// src/app/(protected)/admin/reservasi/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ActionButtons from './ActionButtons';
import DetailReservasiModal from './DetailReservasiModal'; 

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

  const searchParams = await props.searchParams;
  const filterLokasi = searchParams?.lokasi || '';
  const filterStatus = searchParams?.status || '';
  
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;

  let query = supabase
    .from('jadwal_reservasi')
    .select(`
      id,
      created_at,
      waktu_mulai_rencana,
      waktu_selesai_rencana,
      status_reservasi,
      persetujuan_host,
      persetujuan_admin,
      tujuan_riset,
      profiles!user_id ( nama_lengkap, instansi, tipe_user, poin_disiplin ), 
      katalog_alat!inner ( nama_alat, wajib_acc_admin, lokasi ),
      host:profiles!host_id ( nama_lengkap )
    `)
    .order('created_at', { ascending: false });

  if (filterLokasi) {
    query = query.eq('katalog_alat.lokasi', filterLokasi);
  }
  
  if (filterStatus) {
    query = query.eq('status_reservasi', filterStatus);
  }

  const { data: allReservasi, error } = await query;

  if (error) {
    console.error("🚨 ERROR SUPABASE RESERVASI:", error.message);
  }

  const reservasi = allReservasi ?? [];

  const { data: alatData } = await supabase.from('katalog_alat').select('lokasi');
  const uniqueLokasi = Array.from(new Set(alatData?.map(a => a.lokasi).filter(Boolean))).sort();

  // Pengurutan Kustom
  const reservasiTersortir = [...reservasi].sort((a, b) => {
    
    // =========================================================
    // TAHAP 1: PENENTUAN KELAS PRIORITAS (Bobot 0-3)
    // =========================================================
    const getBobot = (item: any) => {
      
      // Pastikan status utamanya benar-benar masih aktif menunggu
      if (item.status_reservasi === 'Menunggu Persetujuan') {
        // Kelompok 1: Perlu ACC Admin (Host sudah ACC atau tidak perlu)
        if (
          (item.persetujuan_host === 'Tidak Perlu' || item.persetujuan_host === 'Disetujui') &&
          item.persetujuan_admin === 'Menunggu'
        ) {
          return 0;
        }
        
        // Kelompok 2: Tertahan di Host
        if (item.persetujuan_host === 'Menunggu') {
          return 1;
        }
      }
      
      // Kelompok 3: Sedang Berjalan
      if (item.status_reservasi === 'Sedang Berjalan') {
        return 2;
      }

      // Kelompok 4: Status riwayat lainnya (Disetujui, Selesai, Ditolak, Batal)
      return 3;
    };

    const bobotA = getBobot(a);
    const bobotB = getBobot(b);

    // =========================================================
    // TAHAP 2: PENGURUTAN BERDASARKAN KELAS
    // =========================================================
    // Karena 0 < 1 < 2 < 3, maka Kelompok 1 otomatis paling atas, 
    // disusul Kelompok 2, Kel. 3, dan Kel. 4.
    if (bobotA !== bobotB) {
      return bobotA - bobotB; 
    }

    // =========================================================
    // TAHAP 3: PENGURUTAN TANGGAL DALAM KELAS YANG SAMA
    // =========================================================
    const waktuA = a.waktu_mulai_rencana ? new Date(a.waktu_mulai_rencana).getTime() : Infinity;
    const waktuB = b.waktu_mulai_rencana ? new Date(b.waktu_mulai_rencana).getTime() : Infinity;

    if (bobotA === 0 || bobotA === 1) {
      // Kelompok 1 & 2: Urutkan dari waktu terdekat (Ascending)
      return waktuA - waktuB;
    } else {
      // Kelompok 3 & 4: Urutkan dari waktu terjauh/terbaru (Descending)
      return waktuB - waktuA; 
    }
  });

  const totalItems = reservasiTersortir.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedData = reservasiTersortir.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const getPageUrl = (page: number) => {
    const params = new URLSearchParams();
    if (filterLokasi) params.set('lokasi', filterLokasi);
    if (filterStatus) params.set('status', filterStatus);
    params.set('page', page.toString());
    return `/admin/reservasi?${params.toString()}`;
  };

  const formatTglLengkap = (tglMulai: string, tglSelesai: string) => {
    const mulai = new Date(tglMulai);
    const selesai = new Date(tglSelesai);
    
    const tglMulaiStr = mulai.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    const tglSelesaiStr = selesai.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    
    const jamMulai = mulai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const jamSelesai = selesai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    if (tglMulaiStr === tglSelesaiStr) {
      return { 
        tanggalUtama: tglMulaiStr, 
        detailWaktu: `${jamMulai} - ${jamSelesai}`,
        isMulti: false
      };
    } 
    
    return { 
      tanggalUtama: `${tglMulaiStr}  ➔  ${tglSelesaiStr}`, 
      detailWaktu: `${jamMulai} (Mulai)  -  ${jamSelesai} (Selesai)`,
      isMulti: true
    };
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

        {/* ========================================== */}
        {/* PANEL FILTER BARU */}
        {/* ========================================== */}
        <form method="GET" action="/admin/reservasi" className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          
          {/* Dropdown Filter Lokasi */}
          <select 
            name="lokasi" 
            defaultValue={filterLokasi} 
            className="w-full md:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <option value="">Semua Lokasi Lab</option>
            {uniqueLokasi.map(loc => (
              <option key={loc as string} value={loc as string}>{loc as string}</option>
            ))}
          </select>

          {/* Dropdown Filter Status */}
          <select 
            name="status" 
            defaultValue={filterStatus} 
            className="w-full md:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <option value="">Semua Status Ajuan</option>
            <option value="Menunggu Persetujuan">Menunggu Persetujuan</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Sedang Berjalan">Sedang Berjalan</option>
            <option value="Selesai">Selesai</option>
            <option value="Ditolak">Ditolak</option>
            <option value="Batal">Batal</option>
          </select>
          
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-colors">
            Filter
          </button>

          {(filterLokasi || filterStatus) && (
            <Link href="/admin/reservasi" className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center" title="Hapus Filter">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </Link>
          )}
        </form>
      </div>

      {paginatedData.length > 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
          <div className="overflow-x-auto">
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
                {paginatedData.map((item: any) => {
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

                      <td className="p-5 min-w-[220px]">
                        {(() => {
                          const { tanggalUtama, detailWaktu, isMulti } = formatTglLengkap(item.waktu_mulai_rencana, item.waktu_selesai_rencana);
                          return (
                            <div className="flex flex-col">
                              {isMulti && (
                                <span className="text-[9px] font-black uppercase text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30 px-1.5 py-0.5 rounded w-max mb-1">
                                  Pengujian Berkelanjutan
                                </span>
                              )}
                              <span className="text-sm font-bold text-slate-700 dark:text-slate-300 transition-colors">{tanggalUtama}</span>
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md inline-block w-fit mt-1 transition-colors ${
                                isMulti 
                                  ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400' 
                                  : 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                              }`}>
                                {detailWaktu}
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
                            <DetailReservasiModal item={item} />
                          </div>
                        ) : item.status_reservasi === 'Menunggu Persetujuan' ? (
                          <div className="flex flex-col">
                            {/* Pass status_reservasi ke ActionButtons agar komponen anak tahu kondisinya */}
                            <ActionButtons reservasiId={item.id} statusReservasi={item.status_reservasi} />
                            <DetailReservasiModal item={item} />
                          </div>
                        ) : (
                          <div className="text-center flex flex-col items-center">
                            {/* Munculkan Tombol Selesai Paksa jika Sedang Berjalan */}
                            {item.status_reservasi === 'Sedang Berjalan' ? (
                              <ActionButtons reservasiId={item.id} statusReservasi={item.status_reservasi} />
                            ) : (
                              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">
                                {item.status_reservasi === 'Selesai' ? 'Berhasil Selesai' : 'Selesai Diproses'}
                              </span>
                            )}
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
          
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Menampilkan <strong className="text-slate-800 dark:text-slate-200">{startIndex + 1}-{Math.min(startIndex + ITEMS_PER_PAGE, totalItems)}</strong> dari <strong className="text-slate-800 dark:text-slate-200">{totalItems}</strong> ajuan
              </span>
              
              <div className="flex items-center gap-2">
                {currentPage > 1 ? (
                  <Link href={getPageUrl(currentPage - 1)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    &larr; Prev
                  </Link>
                ) : (
                  <span className="px-3 py-1.5 border border-transparent text-sm font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                    &larr; Prev
                  </span>
                )}

                <span className="px-3 py-1.5 text-sm font-extrabold text-blue-600 dark:text-blue-400">
                  {currentPage} / {totalPages}
                </span>

                {currentPage < totalPages ? (
                  <Link href={getPageUrl(currentPage + 1)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    Next &rarr;
                  </Link>
                ) : (
                  <span className="px-3 py-1.5 border border-transparent text-sm font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                    Next &rarr;
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Belum ada antrean reservasi masuk.</p>
        </div>
      )}
    </div>
  );
}