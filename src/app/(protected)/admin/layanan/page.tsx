// src/app/(protected)/admin/layanan/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import LemburActionButtons from '../../dashboard/LemburActionButtons';
import PerpanjanganActionButtons from '../../dashboard/PerpanjanganActionButtons';
import BebasLabActionButtons from '../../dashboard/BebasLabActionButtons';
import K3ActionButtons from './K3ActionButtons';
import DetailLayananModal from './DetailLayananModal';

export const metadata = { title: 'Manajemen Layanan & K3 Admin - PRTPP' };
export const dynamic = 'force-dynamic';

export default async function AdminLayananPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Proteksi Halaman Admin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  const userRole = profile?.role;
  const searchParams = await props.searchParams;

  const activeTab = searchParams?.tab || 'antrean'; // 'antrean' | 'arsip'
  const searchQuery = searchParams?.q || '';

  // =========================================================================
  // 2. FETCH DATA K3, LEMBUR, PERPANJANGAN, BEBAS LAB
  // =========================================================================
  let queryK3 = supabase
    .from('laporan_k3')
    .select('*, profiles!pelapor_id(nama_lengkap, no_hp, instansi)')
    .order('waktu_kejadian', { ascending: false });

  let queryLembur = supabase
    .from('pengajuan_lembur')
    .select('*, profiles!user_id(nama_lengkap, instansi, tipe_user, nip, nim_nik, no_hp, asal_kelris)')
    .order('tanggal_lembur', { ascending: false });

  let queryPerpanjangan = supabase
    .from('pengajuan_perpanjangan')
    .select('*, profiles!user_id(nama_lengkap, instansi, tipe_user)')
    .order('created_at', { ascending: false });

  // Sertakan join ke profiles!host_id agar nama Peneliti Host Pembimbing tampil di DetailLayananModal
  let queryBebasLab = supabase
    .from('pengajuan_bebas_lab')
    .select('*, profiles!user_id(nama_lengkap, instansi), profiles_host:profiles!host_id(nama_lengkap, nip, asal_kelris)')
    .order('created_at', { ascending: false });

  if (activeTab === 'antrean') {
    queryK3 = queryK3.eq('status_laporan', 'Menunggu Tindakan');
    queryLembur = queryLembur.eq('persetujuan_admin', 'Menunggu').in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);
    queryPerpanjangan = queryPerpanjangan.eq('persetujuan_admin', 'Menunggu').in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);
    queryBebasLab = queryBebasLab.eq('persetujuan_admin', 'Menunggu').in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);
  } else {
    queryK3 = queryK3.neq('status_laporan', 'Menunggu Tindakan');
    queryLembur = queryLembur.neq('persetujuan_admin', 'Menunggu');
    queryPerpanjangan = queryPerpanjangan.neq('persetujuan_admin', 'Menunggu');
    queryBebasLab = queryBebasLab.neq('persetujuan_admin', 'Menunggu');
  }

  const [
    { data: laporanK3Raw },
    { data: ajuanLemburRaw },
    { data: ajuanPerpanjanganRaw },
    { data: ajuanBebasLabRaw }
  ] = await Promise.all([queryK3, queryLembur, queryPerpanjangan, queryBebasLab]);

  // Helper Filter Pencarian Teks
  const applySearch = (list: any[]) => {
    if (!searchQuery.trim()) return list || [];
    const qLower = searchQuery.toLowerCase();
    return (list || []).filter((item: any) => {
      const namaUser = item.profiles?.nama_lengkap?.toLowerCase() || '';
      const instansi = item.profiles?.instansi?.toLowerCase() || '';
      const namaHost = item.profiles_host?.nama_lengkap?.toLowerCase() || '';
      const ekstra = (
        item.jenis_insiden ||
        item.judul_penelitian ||
        item.tujuan_lembur ||
        item.alasan_perpanjangan ||
        ''
      ).toLowerCase();
      return (
        namaUser.includes(qLower) ||
        instansi.includes(qLower) ||
        namaHost.includes(qLower) ||
        ekstra.includes(qLower)
      );
    });
  };

  const laporanK3 = applySearch(laporanK3Raw || []);
  const ajuanLembur = applySearch(ajuanLemburRaw || []);
  const ajuanPerpanjangan = applySearch(ajuanPerpanjanganRaw || []);
  const ajuanBebasLab = applySearch(ajuanBebasLabRaw || []);

  // Format Helper
  const formatTgl = (isoDate: string) => {
    if (!isoDate) return '-';
    return new Date(isoDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const createTabUrl = (tab: string) => {
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (searchQuery) params.set('q', searchQuery);
    return `/admin/layanan?${params.toString()}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-20 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-rose-600 dark:text-rose-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Kendali
      </Link>

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
            Manajemen Layanan & K3
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">
            Pusat persetujuan perizinan lembur, perpanjangan riset, bebas lab, dan pelaporan insiden keselamatan.
          </p>
        </div>
      </div>

      {/* TAB BAR & PENCARIAN */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 mb-8 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl w-full md:w-auto">
          <Link
            href={createTabUrl('antrean')}
            className={`flex-1 md:flex-initial px-5 py-2 rounded-xl text-xs font-black transition-all text-center ${
              activeTab === 'antrean'
                ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            ⚡ Menunggu Persetujuan
          </Link>
          <Link
            href={createTabUrl('arsip')}
            className={`flex-1 md:flex-initial px-5 py-2 rounded-xl text-xs font-black transition-all text-center ${
              activeTab === 'arsip'
                ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            📂 Arsip & Riwayat
          </Link>
        </div>

        <form method="GET" action="/admin/layanan" className="flex items-center gap-2 w-full md:w-auto">
          <input type="hidden" name="tab" value={activeTab} />
          <input 
            type="text" 
            name="q" 
            placeholder="Cari periset / instansi / judul..." 
            defaultValue={searchQuery}
            className="w-full md:w-64 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold outline-none focus:ring-2 focus:ring-rose-500 text-slate-800 dark:text-slate-100"
          />
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors">
            Cari
          </button>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* KONDISI 1: JIKA TAB "MENUNGGU PERSETUJUAN" (KARTU GRID ANTREAN) */}
      {/* ========================================================================= */}
      {activeTab === 'antrean' ? (
        <div className="space-y-12">
          
          {/* SEKSI K3 */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-7 bg-red-600 rounded-full animate-pulse"></span>
              Insiden K3 Menunggu Tindakan ({laporanK3.length})
            </h2>

            {laporanK3.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {laporanK3.map((req: any) => (
                  <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative flex flex-col overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{req.jenis_insiden}</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">Pelapor: <strong>{req.profiles?.nama_lengkap}</strong></p>
                      </div>
                      <DetailLayananModal type="k3" item={req} />
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mb-3 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg space-y-1">
                      <p className="text-red-600 dark:text-red-400 font-semibold">📍 {req.lokasi_kejadian}</p>
                      <p>📅 {formatTgl(req.waktu_kejadian)}</p>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 mb-4 line-clamp-3 italic">"{req.deskripsi}"</p>

                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                      <K3ActionButtons id={req.id} statusSaatIni={req.status_laporan} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-sm">
                Laboratorium aman. Tidak ada insiden K3 menggantung.
              </div>
            )}
          </section>

          {/* SEKSI LEMBUR */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-7 bg-amber-500 rounded-full"></span>
              Ajuan Lembur Menunggu Persetujuan ({ajuanLembur.length})
            </h2>

            {ajuanLembur.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ajuanLembur.map((req: any) => (
                  <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-amber-200 dark:border-amber-900/50 shadow-sm relative flex flex-col overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">{req.profiles?.nama_lengkap}</h3>
                        <p className="text-xs text-slate-500">{req.profiles?.instansi || req.profiles?.asal_kelris || '-'}</p>
                      </div>
                      <DetailLayananModal type="lembur" item={req} />
                    </div>

                    {req.judul_penelitian && (
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2 line-clamp-2">
                        🔬 {req.judul_penelitian}
                      </p>
                    )}

                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-xs mb-3 space-y-1">
                      <p>📅 <strong>{formatTgl(req.tanggal_lembur)}</strong></p>
                      <p className="text-amber-700 dark:text-amber-400 font-bold">
                        ⏰ {req.waktu_mulai?.slice(0, 5)} – {req.waktu_selesai?.slice(0, 5)} WIB
                      </p>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 line-clamp-2 italic">"{req.tujuan_lembur}"</p>

                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                      {userRole === 'superadmin' ? (
                        <LemburActionButtons id={req.id} peran="admin" />
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold block text-center">🔒 Khusus Superadmin</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-sm">
                Tidak ada pengajuan lembur yang menggantung.
              </div>
            )}
          </section>

          {/* SEKSI PERPANJANGAN */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-7 bg-orange-500 rounded-full"></span>
              Perpanjangan Riset Menunggu Persetujuan ({ajuanPerpanjangan.length})
            </h2>

            {ajuanPerpanjangan.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ajuanPerpanjangan.map((req: any) => (
                  <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-orange-200 dark:border-orange-900/50 shadow-sm relative flex flex-col overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500"></div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">{req.profiles?.nama_lengkap}</h3>
                        <p className="text-xs text-slate-500">{req.profiles?.instansi}</p>
                      </div>
                      <DetailLayananModal type="perpanjangan" item={req} />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-xs mb-3">
                      Batas Baru: <strong className="text-orange-600">{formatTgl(req.tanggal_berakhir_baru)}</strong>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 line-clamp-2 italic">"{req.alasan_perpanjangan}"</p>

                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                      <PerpanjanganActionButtons id={req.id} peran="admin" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-sm">
                Tidak ada pengajuan perpanjangan riset.
              </div>
            )}
          </section>

          {/* SEKSI BEBAS LAB */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-7 bg-emerald-500 rounded-full"></span>
              Verifikasi Bebas Lab Menunggu Approval ({ajuanBebasLab.length})
            </h2>

            {ajuanBebasLab.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ajuanBebasLab.map((req: any) => (
                  <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-emerald-200 dark:border-emerald-900/50 shadow-sm relative flex flex-col overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500"></div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">{req.profiles?.nama_lengkap}</h3>
                        <p className="text-xs text-slate-500">{req.profiles?.instansi}</p>
                      </div>
                      <DetailLayananModal type="bebas_lab" item={req} />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-xs mb-4">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Host Pembimbing</span>
                      <strong className="text-slate-700 dark:text-slate-200">
                        👨‍🔬 {req.profiles_host?.nama_lengkap || req.host_id || 'Sivitas Mandiri'}
                      </strong>
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                      <BebasLabActionButtons id={req.id} peran="admin" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-sm">
                Belum ada pengajuan bebas lab.
              </div>
            )}
          </section>

        </div>
      ) : (

        /* ========================================================================= */
        /* KONDISI 2: JIKA TAB "ARSIP & RIWAYAT" (DITAMPILKAN DALAM TABEL RINGKAS) */
        /* ========================================================================= */
        <div className="space-y-10">
          
          {/* TABEL ARSIP K3 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                <span>🛡️</span> Arsip Pelaporan Insiden K3
              </h3>
              <span className="text-xs font-bold text-slate-500">{laporanK3.length} Rekaman</span>
            </div>
            
            {laporanK3.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold">
                    <tr>
                      <th className="p-4">Tanggal</th>
                      <th className="p-4">Pelapor</th>
                      <th className="p-4">Jenis Insiden</th>
                      <th className="p-4">Lokasi</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {laporanK3.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-bold text-slate-700 dark:text-slate-300">{formatTgl(item.waktu_kejadian)}</td>
                        <td className="p-4 font-medium text-slate-800 dark:text-slate-200">{item.profiles?.nama_lengkap}</td>
                        <td className="p-4 text-slate-700 dark:text-slate-300 font-semibold">{item.jenis_insiden}</td>
                        <td className="p-4 text-red-600 dark:text-red-400 font-medium">📍 {item.lokasi_kejadian}</td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-md font-bold text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            {item.status_laporan}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <DetailLayananModal type="k3" item={item} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-slate-400 text-xs">Tidak ada riwayat insiden K3.</p>
            )}
          </div>

          {/* TABEL ARSIP LEMBUR */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                <span>🌙</span> Arsip Perizinan Akses Lembur
              </h3>
              <span className="text-xs font-bold text-slate-500">{ajuanLembur.length} Rekaman</span>
            </div>

            {ajuanLembur.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold">
                    <tr>
                      <th className="p-4">Tanggal Lembur</th>
                      <th className="p-4">Periset</th>
                      <th className="p-4">Instansi</th>
                      <th className="p-4">Waktu Akses</th>
                      <th className="p-4">Persetujuan</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ajuanLembur.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-bold text-slate-700 dark:text-slate-300">{formatTgl(item.tanggal_lembur)}</td>
                        <td className="p-4 font-medium text-slate-800 dark:text-slate-200">{item.profiles?.nama_lengkap}</td>
                        <td className="p-4 text-slate-500">{item.profiles?.instansi}</td>
                        <td className="p-4 text-amber-700 dark:text-amber-400 font-bold">
                          {item.waktu_mulai?.slice(0, 5)} – {item.waktu_selesai?.slice(0, 5)} WIB
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-md font-bold text-[10px] border ${
                            item.persetujuan_admin === 'Disetujui' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {item.persetujuan_admin}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <DetailLayananModal type="lembur" item={item} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-slate-400 text-xs">Tidak ada riwayat perizinan lembur.</p>
            )}
          </div>

          {/* TABEL ARSIP PERPANJANGAN */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                <span>⏳</span> Arsip Perpanjangan Masa Riset
              </h3>
              <span className="text-xs font-bold text-slate-500">{ajuanPerpanjangan.length} Rekaman</span>
            </div>

            {ajuanPerpanjangan.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold">
                    <tr>
                      <th className="p-4">Periset</th>
                      <th className="p-4">Instansi</th>
                      <th className="p-4">Batas Akhir Baru</th>
                      <th className="p-4">Status Admin</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ajuanPerpanjangan.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-medium text-slate-800 dark:text-slate-200">{item.profiles?.nama_lengkap}</td>
                        <td className="p-4 text-slate-500">{item.profiles?.instansi}</td>
                        <td className="p-4 font-bold text-orange-600 dark:text-orange-400">{formatTgl(item.tanggal_berakhir_baru)}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-md font-bold text-[10px] border ${
                            item.persetujuan_admin === 'Disetujui' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {item.persetujuan_admin}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <DetailLayananModal type="perpanjangan" item={item} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-slate-400 text-xs">Tidak ada riwayat perpanjangan riset.</p>
            )}
          </div>

          {/* TABEL ARSIP BEBAS LAB */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                <span>🎓</span> Arsip Surat Bebas Lab
              </h3>
              <span className="text-xs font-bold text-slate-500">{ajuanBebasLab.length} Rekaman</span>
            </div>

            {ajuanBebasLab.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold">
                    <tr>
                      <th className="p-4">Periset</th>
                      <th className="p-4">Instansi</th>
                      <th className="p-4">Host Pembimbing</th>
                      <th className="p-4">Status Admin</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ajuanBebasLab.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-medium text-slate-800 dark:text-slate-200">{item.profiles?.nama_lengkap}</td>
                        <td className="p-4 text-slate-500">{item.profiles?.instansi}</td>
                        <td className="p-4 text-slate-700 dark:text-slate-300 font-medium">
                          {item.profiles_host?.nama_lengkap || item.host_id || '-'}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-md font-bold text-[10px] border ${
                            item.persetujuan_admin === 'Disetujui' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {item.persetujuan_admin}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <DetailLayananModal type="bebas_lab" item={item} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-slate-400 text-xs">Tidak ada riwayat verifikasi bebas lab.</p>
            )}
          </div>

        </div>
      )}

    </div>
  );
}