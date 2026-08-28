// src/app/(protected)/superadmin/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ToggleAcc from './ToggleAcc';
import FormPengumuman from './FormPengumuman';
import MasterDataPanel from './MasterDataPanel';
import DatabaseExportPanel from './DatabaseExportPanel';
import UserAccessControls from './UserAccessControls';
import TombolAturKuota from './TombolAturKuota';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Pusat Kendali Superadmin - ORPPLabGK' };

export default async function SuperadminPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  const searchParams = await props.searchParams;
  const activeTab = searchParams?.tab || 'analitik';
  const q = searchParams?.q?.toLowerCase() || '';
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;

  // 2. Query Data Lengkap
  const [
    { data: setting },
    { data: pengumuman },
    { data: allUsers },
    { data: allReservasi },
    { data: allKuota },
    { data: allMasterData },
    { data: allAlat }
  ] = await Promise.all([
    supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single(),
    supabase.from('pengumuman_global').select('*').eq('id', 1).single(),
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('jadwal_reservasi').select('*, katalog_alat(nama_alat, lokasi)'),
    supabase.from('kuota_kelris').select('*'),
    supabase.from('master_data').select('*').order('nilai', { ascending: true }),
    supabase.from('katalog_alat').select('id, nama_alat, status_operasional')
  ]);

  const isWajibAcc = setting?.wajib_acc_admin ?? true;
  const usersList = allUsers ?? [];
  const reservasiList = allReservasi ?? [];
  const masterDataList = allMasterData ?? [];
  const alatList = allAlat ?? [];
  const kuotaMap = new Map((allKuota || []).map(k => [k.nama_kelris, k]));

  // =========================================================================
  // LOGIKA ANALITIK DATA KOMPREHENSIF
  // =========================================================================
  const totalInternal = usersList.filter(u => u.tipe_user?.toLowerCase().includes('internal')).length;
  const totalExternal = usersList.filter(u => u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa')).length;
  const pendingUsers = usersList.filter(u => u.status_akun?.includes('Menunggu')).length;

  // Helper konversi ke milidetik yang aman
  const parseToMs = (timeStr?: string | null) => {
    if (!timeStr) return null;
    const d = new Date(timeStr);
    return isNaN(d.getTime()) ? null : d.getTime();
  };

  const nowMs = Date.now();
  const tigaPuluhHariLaluMs = nowMs - (30 * 24 * 60 * 60 * 1000);

  // 1. Durasi Total Penggunaan Alat (Jam) - Berbasis Waktu Aktual (30 Hari Terakhir)
  let totalDurasiJam = 0;
  let totalSelesai = 0;

  reservasiList.forEach(r => {
    if (r.status_reservasi === 'Selesai') {
      totalSelesai += 1;

      // Prioritas 1: Waktu Aktual, Fallback: Waktu Rencana
      const startMs = parseToMs(r.waktu_mulai_aktual) || parseToMs(r.waktu_mulai_rencana);
      const endMs = parseToMs(r.waktu_selesai_aktual) || parseToMs(r.waktu_selesai_rencana);

      // Hanya hitung jika berada dalam rentang 30 hari terakhir dan durasi valid
      if (startMs && endMs && endMs > startMs && startMs >= tigaPuluhHariLaluMs) {
        totalDurasiJam += (endMs - startMs) / (1000 * 60 * 60);
      }
    }
  });

  const completionRate = reservasiList.length > 0 
    ? Math.round((totalSelesai / reservasiList.filter(r => !['Batal', 'Ditolak'].includes(r.status_reservasi)).length || 1) * 100) 
    : 0;

  // 2. Distribusi Kelris & Bimbingan
  type MenteeDetail = { id: string; nama: string; jenjang: string; instansi: string };
  type HostDetail = { id: string; nama: string; mentees: MenteeDetail[] };
  type KelrisStats = { internal: number; eksternalTotal: number; hosts: Record<string, HostDetail> };
  const distribusiKelris: Record<string, KelrisStats> = {};

  const activeUsersList = usersList.filter(u => u.status_akun === 'Aktif');

  activeUsersList.forEach(u => {
    if (u.tipe_user?.toLowerCase().includes('internal')) {
      const kelris = u.asal_kelris || 'Tidak Ditentukan';
      if (!distribusiKelris[kelris]) distribusiKelris[kelris] = { internal: 0, eksternalTotal: 0, hosts: {} };
      distribusiKelris[kelris].internal += 1;
      distribusiKelris[kelris].hosts[u.id] = { id: u.id, nama: u.nama_lengkap, mentees: [] };
    }
  });

  activeUsersList.forEach(u => {
    const isEksternal = u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa');
    if (isEksternal) {
      const hostId = u.host_id;
      let kelris = 'Belum Ada Host / Eksternal Mandiri';
      let hostName = 'Tanpa Host Pendamping';

      if (hostId) {
        const hostData = usersList.find(h => h.id === hostId);
        if (hostData) {
          kelris = hostData.asal_kelris || 'Tidak Ditentukan';
          hostName = hostData.nama_lengkap;
        } else {
          kelris = 'Host Tidak Ditemukan';
        }
      }

      if (!distribusiKelris[kelris]) distribusiKelris[kelris] = { internal: 0, eksternalTotal: 0, hosts: {} };
      const hostKey = hostId || 'none';
      if (!distribusiKelris[kelris].hosts[hostKey]) {
        distribusiKelris[kelris].hosts[hostKey] = { id: hostKey, nama: hostName, mentees: [] };
      }

      distribusiKelris[kelris].hosts[hostKey].mentees.push({
        id: u.id,
        nama: u.nama_lengkap,
        jenjang: u.jenjang_eksternal || 'Lainnya',
        instansi: u.instansi || '-'
      });
      distribusiKelris[kelris].eksternalTotal += 1;
    }
  });

  const sortedDistribusi = Object.entries(distribusiKelris).sort((a, b) => {
    return (b[1].internal + b[1].eksternalTotal) - (a[1].internal + a[1].eksternalTotal);
  });

  // 3. Top Instrumen
  const toolUsageCount = reservasiList.reduce((acc, curr) => {
    if (curr.status_reservasi === 'Ditolak' || curr.status_reservasi === 'Batal') return acc;
    const alatName = curr.katalog_alat?.nama_alat || 'Alat Telah Dihapus';
    acc[alatName] = (acc[alatName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topTools = Object.entries(toolUsageCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxToolUsage = Math.max(...topTools.map(t => t[1]), 1);

  // 4. Tren Bulanan
  const currentYear = new Date().getFullYear();
  const monthlyTrend = new Array(12).fill(0);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

  reservasiList.forEach(req => {
    if (['Ditolak', 'Batal'].includes(req.status_reservasi)) return;
    if (req.waktu_mulai_rencana) {
      const date = new Date(req.waktu_mulai_rencana);
      if (date.getFullYear() === currentYear) monthlyTrend[date.getMonth()] += 1;
    }
  });
  const maxMonthly = Math.max(...monthlyTrend, 1);

  // 5. Sebaran Instansi Eksternal Terbanyak
  const instansiMap: Record<string, number> = {};
  usersList.forEach(u => {
    if ((u.tipe_user === 'Eksternal' || u.tipe_user?.includes('Mahasiswa')) && u.instansi) {
      instansiMap[u.instansi] = (instansiMap[u.instansi] || 0) + 1;
    }
  });
  const topInstansi = Object.entries(instansiMap).sort((a, b) => b[1] - a[1]).slice(0, 4);

  // ================= FILTER & PAGINASI DIREKTORI =================
  const filteredUsers = usersList.filter(u => 
    u.nama_lengkap?.toLowerCase().includes(q) || 
    u.email?.toLowerCase().includes(q)
  );
  const totalUsersCount = filteredUsers.length;
  const totalPages = Math.ceil(totalUsersCount / ITEMS_PER_PAGE) || 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUsers = filteredUsers.slice(offset, offset + ITEMS_PER_PAGE);

  const getTabUrl = (tab: string) => `/superadmin?tab=${tab}`;
  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    params.set('tab', 'users');
    if (q) params.set('q', q);
    params.set('page', pageNumber.toString());
    return `/superadmin?${params.toString()}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8 pb-20 transition-colors duration-300">
      
      {/* HEADER UTAMA */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Pusat Kendali Superadmin</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
            Tata kelola hak akses, monitoring analitik utilisasi lab, dan manajemen konfigurasi sistem.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            Ke Dasbor Periset &rarr;
          </Link>
          <Link 
            href="/superadmin/analitik" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2"
          >
            <span>📈</span> Buka Analitik Mendalam &rarr;
          </Link>
        </div>
      </div>

      {/* NAVIGASI TAB MENU */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar pb-1">
        {[
          { key: 'analitik', label: '📊 Analitik & Utilisasi', count: null },
          { key: 'kelris', label: '👥 Kelris & Kuota', count: sortedDistribusi.length },
          { key: 'users', label: '🛡️ Manajemen Pengguna', count: usersList.length },
          { key: 'settings', label: '⚙️ Konfigurasi Sistem', count: null }
        ].map(tab => (
          <Link
            key={tab.key}
            href={getTabUrl(tab.key)}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== null && (
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                activeTab === tab.key ? 'bg-blue-700 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {tab.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ANALITIK & UTILISASI LAB */}
      {/* ========================================================================= */}
      {activeTab === 'analitik' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          
          {/* KPI CARDS RINGKASAN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Reservasi</p>
              <p className="text-3xl font-black text-slate-800 dark:text-slate-100">{reservasiList.length}</p>
              <span className="text-[10px] text-emerald-600 font-bold mt-1 inline-block">✓ {totalSelesai} selesai dieksekusi</span>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Jam Operasional Alat</p>
              <p className="text-3xl font-black text-emerald-800 dark:text-emerald-200">{Math.round(totalDurasiJam)} <span className="text-sm font-bold">Jam</span></p>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 inline-block">Akumulasi penggunaan lab</span>
            </div>
            <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-900/40 shadow-sm">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Tingkat Penyelesaian</p>
              <p className="text-3xl font-black text-blue-800 dark:text-blue-200">{completionRate}%</p>
              <span className="text-[10px] text-blue-700 dark:text-blue-400 font-medium mt-1 inline-block">Rasio sukses pengujian</span>
            </div>
            <div className="bg-purple-50 dark:bg-purple-950/20 p-5 rounded-2xl border border-purple-100 dark:border-purple-900/40 shadow-sm">
              <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1">Total Instrumen Lab</p>
              <p className="text-3xl font-black text-purple-800 dark:text-purple-200">{alatList.length}</p>
              <span className="text-[10px] text-purple-700 dark:text-purple-400 font-medium mt-1 inline-block">Alat terdaftar di katalog</span>
            </div>
          </div>

          {/* GRAFIK & TOP INSTRUMEN */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Top Instrumen */}
            <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-sm text-white relative overflow-hidden">
              <h2 className="text-xs font-extrabold text-blue-400 mb-5 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span> 5 Instrumen Terpopuler
              </h2>
              <div className="space-y-4">
                {topTools.map(([nama, jumlah], idx) => (
                  <div key={nama}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold truncate max-w-[220px]">{idx + 1}. {nama}</span>
                      <span className="text-blue-400 font-bold">{jumlah} sesi</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full transition-all duration-700" style={{ width: `${(jumlah / maxToolUsage) * 100}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tren Bulanan */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span> Tren Reservasi {currentYear}
                </h2>
                <p className="text-xs text-slate-400 mb-4">Frekuensi reservasi alat masuk tiap bulan.</p>
              </div>
              <div className="h-44 flex items-end justify-between gap-1.5">
                {monthlyTrend.map((count, idx) => (
                  <div key={idx} className="flex flex-col items-center flex-1 h-full justify-end group">
                    <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {count}
                    </span>
                    <div 
                      className="w-full bg-purple-500 dark:bg-purple-600 rounded-t-sm transition-all duration-500 min-h-[4px]" 
                      style={{ height: `${(count / maxMonthly) * 100}%` }}
                    ></div>
                    <span className="text-[9px] text-slate-400 font-bold mt-1.5 uppercase">{monthNames[idx]}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* ASAL INSTANSI EKSTERNAL TERBANYAK */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Kolaborasi Instansi Eksternal Terbanyak
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {topInstansi.map(([instansi, jumlah]) => (
                <div key={instansi} className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-2xl">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate" title={instansi}>{instansi}</p>
                  <p className="text-sm font-black text-blue-600 dark:text-blue-400 mt-1">{jumlah} <span className="text-[10px] font-normal text-slate-400">Periset / Mahasiswa</span></p>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: KELRIS & KUOTA BIMBINGAN */}
      {/* ========================================================================= */}
      {activeTab === 'kelris' && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-in fade-in duration-200">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900">
            <div>
              <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Distribusi Bimbingan & Kuota per Kelris
              </h2>
              <p className="text-xs text-slate-500 mt-1">Kelola batas penerimaan mahasiswa dan monitoring pembagian mentee ke setiap peneliti.</p>
            </div>
          </div>
          
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
            {sortedDistribusi.map(([kelris, data]) => {
              const jenjangList = masterDataList.filter(m => m.kategori === 'JENJANG_EKSTERNAL').map(m => m.nilai);
              const kuotaObj = kuotaMap.get(kelris)?.kuota_jenjang;
              const totalKuotaEksternal = kuotaObj 
                ? Object.values(kuotaObj).reduce((sum: number, val: any) => sum + Number(val), 0) 
                : 0;

              return (
                <details key={kelris} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <summary className="cursor-pointer flex flex-col md:flex-row md:items-center justify-between p-5 list-none outline-none sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-10">
                    <div className="flex items-center gap-3">
                      <span className="bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg text-slate-400 group-open:rotate-90 transition-transform">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                      </span>
                      <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">{kelris}</span>
                    </div>
                    
                    <div className="flex items-center gap-3 mt-3 md:mt-0 ml-10 md:ml-0">
                      <span className="flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold px-3 py-1 rounded-lg text-xs">
                        Internal {data.internal}
                      </span>
                      <span className="flex items-center gap-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-bold px-3 py-1 rounded-lg text-xs">
                        Eksternal {data.eksternalTotal} {totalKuotaEksternal > 0 ? `/ ${totalKuotaEksternal}` : ''}
                      </span>
                      <TombolAturKuota kelris={kelris} kuotaData={kuotaMap.get(kelris)} jenjangList={jenjangList} />
                    </div>
                  </summary>
                  
                  <div className="px-6 pb-6 pt-2 ml-4 border-l-2 border-slate-100 dark:border-slate-800 space-y-4">
                    {totalKuotaEksternal > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3 bg-blue-50 dark:bg-blue-950/30 p-2.5 rounded-xl border border-blue-100 dark:border-blue-900/30">
                        <span className="text-[10px] font-bold text-blue-600 uppercase mr-2 flex items-center">Batas Kuota:</span>
                        {Object.entries(kuotaObj || {}).map(([j, batas]) => (
                          Number(batas) > 0 && (
                            <span key={j} className="text-xs bg-white dark:bg-slate-900 font-bold text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              {j}: <span className="text-blue-600 dark:text-blue-400 ml-1">{Number(batas)}</span>
                            </span>
                          )
                        ))}
                      </div>
                    )}

                    {Object.values(data.hosts).map(host => (
                      <div key={host.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
                          <p className="font-extrabold text-sm text-slate-800 dark:text-slate-100">👨‍🔬 {host.nama}</p>
                          <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">{host.mentees.length} Bimbingan</span>
                        </div>
                        {host.mentees.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {host.mentees.map(m => (
                              <div key={m.id} className="flex flex-col bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{m.nama}</span>
                                <span className="text-[10px] text-slate-400 mt-0.5 truncate">{m.instansi} • <strong className="text-blue-500">{m.jenjang}</strong></span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">Belum ada mahasiswa/periset eksternal bimbingan.</p>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MANAJEMEN HAK AKSES PENGGUNA */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <section className="space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Direktori Pengguna & Hak Akses</h2>
              <p className="text-xs text-slate-400">Kelola status verifikasi akun, role (Admin/User), dan izin periset.</p>
            </div>
            
            <form method="GET" action="/superadmin" className="flex items-center gap-2 w-full md:w-auto">
              <input type="hidden" name="tab" value="users" />
              <div className="relative flex-1 md:w-64">
                <input 
                  type="text" 
                  name="q" 
                  defaultValue={q} 
                  placeholder="Cari nama atau email..." 
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                />
                <svg className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>
              <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold">
                Cari
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 w-2/5">Profil Periset</th>
                    <th className="p-4 w-1/4">Kontak</th>
                    <th className="p-4">Kontrol Hak Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {paginatedUsers.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${usr.tipe_user === 'Internal' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                            {usr.nama_lengkap?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{usr.nama_lengkap}</p>
                            <p className="text-[11px] text-slate-400 truncate">{usr.instansi} • {usr.tipe_user === 'Internal' ? usr.asal_kelris : usr.jenjang_eksternal}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{usr.email}</p>
                        <p className="text-[10px] text-slate-400">{usr.no_hp || '-'}</p>
                      </td>
                      <td className="p-4">
                        <UserAccessControls 
                          userId={usr.id} 
                          currentRole={usr.role} 
                          currentStatus={usr.status_akun} 
                          isSelf={usr.id === user.id} 
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Menampilkan <strong>{offset + 1}</strong> - <strong>{Math.min(offset + ITEMS_PER_PAGE, totalUsersCount)}</strong> dari <strong>{totalUsersCount}</strong> pengguna
                </span>
                <div className="flex gap-2">
                  <Link href={createPageUrl(Math.max(currentPage - 1, 1))} className="px-3 py-1 rounded-lg border text-xs font-bold bg-white dark:bg-slate-900">Prev</Link>
                  <span className="px-2 text-xs font-bold self-center">Hal {currentPage} / {totalPages}</span>
                  <Link href={createPageUrl(Math.min(currentPage + 1, totalPages))} className="px-3 py-1 rounded-lg border text-xs font-bold bg-white dark:bg-slate-900">Next</Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: KONFIGURASI SISTEM & MASTER DATA */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 flex flex-col gap-6">
              <section className="bg-rose-50 dark:bg-rose-950/20 p-6 rounded-3xl border border-rose-100 dark:border-rose-900/30">
                <h2 className="text-sm font-bold text-rose-900 dark:text-rose-400 mb-1">📢 Siaran Pengumuman Global</h2>
                <p className="text-xs text-rose-700/80 dark:text-rose-500 mb-4">Pesan darurat atau instruksi pada banner publik.</p>
                <FormPengumuman dataAwal={pengumuman} />
              </section>

              <section className="bg-purple-50 dark:bg-purple-950/20 p-6 rounded-3xl border border-purple-100 dark:border-purple-900/30">
                <h2 className="text-sm font-bold text-purple-900 dark:text-purple-400 mb-1">⚡ Kebijakan Auto-Approval</h2>
                <p className="text-xs text-purple-700/80 dark:text-purple-500 mb-4">Konfigurasi birokrasi persetujuan lab secara global.</p>
                <ToggleAcc isWajibAcc={isWajibAcc} />
              </section>
            </div>

            <div className="lg:col-span-2">
              <MasterDataPanel initialData={masterDataList} />
            </div>
          </div>

          <section>
            <DatabaseExportPanel />
          </section>
        </div>
      )}

    </div>
  );
}