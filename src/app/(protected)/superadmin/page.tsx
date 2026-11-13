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
import UserDetailModal from '../admin/users/UserDetailModal';
import TopUpPoinModal from './TopUpPoinModal';

// IMPORT KOMPONEN ANALITIK BARU
import UserDistributionCharts from './_components/UserDistributionCharts';
import TrenReservasiChart from './_components/TrenReservasiChart';
import DemografiAlatCharts from './_components/DemografiAlatCharts';
import { StatusAkunStat, RoleUserStat, StatusAlatStat, JenjangStat, MonthlyTrendStat, TopToolStat } from './_components/types';
import KelrisInteractiveSection from './_components/KelrisInteractiveSection';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pusat Kendali Superadmin - PRTPP' };

export default async function SuperadminPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  // 1. Proteksi Halaman Superadmin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  const searchParams = await props.searchParams;
  const activeTab = searchParams?.tab || 'analitik';
  const q = searchParams?.q?.toLowerCase() || '';
  const filterTipe = searchParams?.tipe || 'all';
  const filterStatus = searchParams?.status || 'all';
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;

  // 2. Fetch Data Lengkap
  const [
    { data: setting },
    { data: pengumuman },
    { data: allUsers },
    { data: allReservasi },
    { data: allKuota },
    { data: allMasterData },
    { data: allAlat },
    { data: allBebasLab }
  ] = await Promise.all([
    supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single(),
    supabase.from('pengumuman_global').select('*').eq('id', 1).single(),
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('jadwal_reservasi').select('*, katalog_alat(nama_alat, lokasi)'),
    supabase.from('kuota_kelris').select('*'),
    supabase.from('master_data').select('*').order('nilai', { ascending: true }),
    supabase.from('katalog_alat').select('id, nama_alat, status_operasional'),
    supabase.from('pengajuan_bebas_lab').select('*, profiles:user_id(nama_lengkap, tipe_user, instansi)').order('created_at', { ascending: false })
  ]);

  const isWajibAcc = setting?.wajib_acc_admin ?? true;
  const usersList = allUsers ?? [];
  const reservasiList = allReservasi ?? [];
  const masterDataList = allMasterData ?? [];
  const alatList = allAlat ?? [];
  const kuotaMap = new Map((allKuota || []).map(k => [k.nama_kelris, k]));

  const hostMap: Record<string, string> = {};
  usersList.forEach(u => {
    if (u.id) hostMap[u.id] = u.nama_lengkap;
  });

  const enrichedUsersList = usersList.map(u => ({
    ...u,
    nama_host: u.host_id ? hostMap[u.host_id] : null
  }));

  // =========================================================================
  // AGREGASI DATA CHART RECHARTS
  // =========================================================================
  const activeUsers = usersList.filter(u => u.status_akun === 'Aktif');
  const totalInternalAktif = activeUsers.filter(u => u.tipe_user?.toLowerCase().includes('internal')).length;
  const totalEksternalAktif = activeUsers.filter(u => u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa')).length;
  const pendingUsers = usersList.filter(u => u.status_akun?.includes('Menunggu')).length;

  // 1. Chart Status Akun
  const statusAkunCount: Record<string, number> = {
    'Aktif': 0,
    'Menunggu ACC': 0,
    'Ditolak': 0,
    'Nonaktif': 0
  };
  usersList.forEach(u => {
    const st = u.status_akun?.includes('Menunggu') ? 'Menunggu ACC' : u.status_akun || 'Aktif';
    statusAkunCount[st] = (statusAkunCount[st] || 0) + 1;
  });

  const statusChartData: StatusAkunStat[] = [
    { name: 'Aktif', value: statusAkunCount['Aktif'] || 0, color: '#10b981' },
    { name: 'Menunggu ACC', value: statusAkunCount['Menunggu ACC'] || 0, color: '#f59e0b' },
    { name: 'Nonaktif', value: statusAkunCount['Nonaktif'] || 0, color: '#64748b' },
    { name: 'Ditolak', value: statusAkunCount['Ditolak'] || 0, color: '#ef4444' }
  ];

  // 2. Chart Role User
  const roleCount: Record<string, number> = {};
  usersList.forEach(u => {
    const r = u.role || 'user';
    roleCount[r] = (roleCount[r] || 0) + 1;
  });
  const roleChartData: RoleUserStat[] = Object.entries(roleCount).map(([role, jumlah]) => ({
    role: role === 'superadmin' ? 'Superadmin' : role === 'admin' ? 'Admin' : 'Periset',
    jumlah
  }));

  // 3. Chart Kesiapan Alat
  const statusAlatCount: Record<string, number> = { 'Tersedia': 0, 'Perbaikan': 0, 'Rusak': 0 };
  alatList.forEach(a => {
    const st = a.status_operasional || 'Tersedia';
    statusAlatCount[st] = (statusAlatCount[st] || 0) + 1;
  });
  const statusAlatChartData: StatusAlatStat[] = [
    { name: 'Tersedia', value: statusAlatCount['Tersedia'], color: '#10b981' },
    { name: 'Perbaikan', value: statusAlatCount['Perbaikan'], color: '#f59e0b' },
    { name: 'Rusak', value: statusAlatCount['Rusak'], color: '#ef4444' }
  ];

  // 4. Demografi Jenjang Eksternal
  const jenjangMap: Record<string, number> = {};
  activeUsers.forEach(u => {
    if (u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa')) {
      const j = u.jenjang_eksternal || 'Lainnya';
      jenjangMap[j] = (jenjangMap[j] || 0) + 1;
    }
  });
  const jenjangChartData: JenjangStat[] = Object.entries(jenjangMap).map(([jenjang, jumlah]) => ({ jenjang, jumlah }));

  // 5. Jam Operasional 30 Hari
  const parseToMs = (timeStr?: string | null) => {
    if (!timeStr) return null;
    const d = new Date(timeStr);
    return isNaN(d.getTime()) ? null : d.getTime();
  };

  const nowMs = Date.now();
  const tigaPuluhHariLaluMs = nowMs - (30 * 24 * 60 * 60 * 1000);
  let totalDurasiJam = 0;
  let totalSelesai = 0;

  reservasiList.forEach(r => {
    if (r.status_reservasi === 'Selesai') {
      totalSelesai += 1;
      const startMs = parseToMs(r.waktu_mulai_aktual) || parseToMs(r.waktu_mulai_rencana);
      const endMs = parseToMs(r.waktu_selesai_aktual) || parseToMs(r.waktu_selesai_rencana);

      if (startMs && endMs && endMs > startMs && startMs >= tigaPuluhHariLaluMs) {
        totalDurasiJam += (endMs - startMs) / (1000 * 60 * 60);
      }
    }
  });

  const validReservasi = reservasiList.filter(r => !['Batal', 'Ditolak'].includes(r.status_reservasi));
  const completionRate = validReservasi.length > 0 ? Math.round((totalSelesai / validReservasi.length) * 100) : 0;

  // 6. Tren Bulanan Multi-Status & Top Tools
  const currentYear = new Date().getFullYear();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

  // Struktur penampung breakdown per bulan
  const monthlyBreakdown = Array.from({ length: 12 }, () => ({
    total: 0,
    selesai: 0,
    aktif: 0,
    batal: 0
  }));

  const toolUsageCount: Record<string, number> = {};

  reservasiList.forEach(req => {
    // Hitung penggunaan alat populer (hanya yang tidak batal/ditolak)
    if (!['Ditolak', 'Batal'].includes(req.status_reservasi)) {
      const alatName = req.katalog_alat?.nama_alat || 'Alat Lain';
      toolUsageCount[alatName] = (toolUsageCount[alatName] || 0) + 1;
    }

    // Agregasi Tren Bulanan berdasarkan Tahun Berjalan
    if (req.waktu_mulai_rencana) {
      const date = new Date(req.waktu_mulai_rencana);
      if (date.getFullYear() === currentYear) {
        const monthIdx = date.getMonth();
        const status = req.status_reservasi;

        monthlyBreakdown[monthIdx].total += 1;

        if (status === 'Selesai') {
          monthlyBreakdown[monthIdx].selesai += 1;
        } else if (['Disetujui', 'Sedang Berjalan', 'Menunggu Persetujuan'].includes(status)) {
          monthlyBreakdown[monthIdx].aktif += 1;
        } else if (['Batal', 'Ditolak'].includes(status)) {
          monthlyBreakdown[monthIdx].batal += 1;
        }
      }
    }
  });

  const monthlyTrendChartData: MonthlyTrendStat[] = monthNames.map((bulan, idx) => ({
    bulan,
    total: monthlyBreakdown[idx].total,
    selesai: monthlyBreakdown[idx].selesai,
    aktif: monthlyBreakdown[idx].aktif,
    batal: monthlyBreakdown[idx].batal
  }));

  const topToolsChartData: TopToolStat[] = Object.entries(toolUsageCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([nama, jumlah]) => ({ nama, jumlah }));

  // Distribusi Kelris
  type MenteeDetail = { id: string; nama: string; jenjang: string; instansi: string };
  type HostDetail = { id: string; nama: string; mentees: MenteeDetail[] };
  type KelrisStats = { internal: number; eksternalTotal: number; hosts: Record<string, HostDetail> };
  const distribusiKelris: Record<string, KelrisStats> = {};

  const activeUsersList = enrichedUsersList.filter(u => u.status_akun === 'Aktif');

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

  // Filtering Tabel Users
  const filteredUsers = enrichedUsersList.filter(u => {
    const matchSearch = 
      u.nama_lengkap?.toLowerCase().includes(q) || 
      u.email?.toLowerCase().includes(q) ||
      u.instansi?.toLowerCase().includes(q);

    const matchTipe = 
      filterTipe === 'all' ? true :
      filterTipe === 'internal' ? u.tipe_user?.toLowerCase().includes('internal') :
      filterTipe === 'eksternal' ? (u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa')) : true;

    const matchStatus = 
      filterStatus === 'all' ? true :
      filterStatus === 'aktif' ? u.status_akun === 'Aktif' :
      filterStatus === 'pending' ? u.status_akun?.includes('Menunggu') :
      filterStatus === 'ditolak' ? u.status_akun === 'Ditolak' :
      filterStatus === 'nonaktif' ? u.status_akun === 'Nonaktif' : true;

    return matchSearch && matchTipe && matchStatus;
  });

  const totalUsersCount = filteredUsers.length;
  const totalPages = Math.ceil(totalUsersCount / ITEMS_PER_PAGE) || 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUsers = filteredUsers.slice(offset, offset + ITEMS_PER_PAGE);

  const getTabUrl = (tab: string) => `/superadmin?tab=${tab}#admin-tabs`;

  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    params.set('tab', 'users');
    if (q) params.set('q', q);
    if (filterTipe !== 'all') params.set('tipe', filterTipe);
    if (filterStatus !== 'all') params.set('status', filterStatus);
    params.set('page', pageNumber.toString());
    return `/superadmin?${params.toString()}#admin-tabs`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 pb-20 transition-colors duration-300">
      
      {/* HEADER UTAMA */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 mb-2 inline-block">
            Sistem Kendali Utama
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Pusat Kendali Superadmin
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-xs sm:text-sm">
            Manajemen verifikasi akun, analitik utilisasi lab, alokasi kuota kelris, dan konfigurasi sistem.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <Link 
            href="/dashboard" 
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <span>🔬</span> Ke Dasbor Periset &rarr;
          </Link>

          <Link 
            href="/admin" 
            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <span>⚙️</span> Portal Admin
          </Link>
        </div>
      </div>

      {/* ANCHOR UNTUK SCROLL MOBILE */}
      <div id="admin-tabs" className="scroll-mt-6"></div>

      {/* NAVIGASI TAB MENU */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar pb-1">
        {[
          { key: 'analitik', label: '📈 Analitik & Intelijen', count: null },
          { key: 'kelris', label: '👥 Kelris & Kuota Bimbingan', count: sortedDistribusi.length },
          { key: 'users', label: '🛡️ Manajemen Hak Akses', count: pendingUsers > 0 ? `${pendingUsers} Pending` : usersList.length },
          { key: 'settings', label: '⚙️ Konfigurasi Sistem', count: null }
        ].map(tab => (
          <Link
            key={tab.key}
            href={getTabUrl(tab.key)}
            scroll={false}
            className={`px-4 py-2.5 text-xs font-extrabold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== null && (
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                activeTab === tab.key 
                  ? 'bg-blue-700 text-white' 
                  : tab.count.toString().includes('Pending')
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {tab.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ANALITIK & INTELIJEN TERPADU */}
      {/* ========================================================================= */}
      {activeTab === 'analitik' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-900 dark:to-indigo-950 p-6 rounded-3xl text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-md mb-2 inline-block">
                Laporan & Forecasting
              </span>
              <h3 className="text-lg font-extrabold">Eksplorasi Analitik Mendalam & Grafik Interaktif</h3>
              <p className="text-xs text-blue-100 mt-1 max-w-xl">
                Akses metrik utilisasi instrumen, matriks keterikatan periset eksternal, dan statistik jam penggunaan laboratorium secara mendetail.
              </p>
            </div>
            <Link
              href="/superadmin/analitik"
              className="bg-white text-blue-700 hover:bg-blue-50 px-5 py-2.5 rounded-xl text-xs font-black shadow transition whitespace-nowrap self-stretch md:self-auto text-center"
            >
              Buka Analitik Mendalam &rarr;
            </Link>
          </div>

          {/* TOP METRICS / KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Pengguna Aktif Terdaftar</p>
              <p className="text-3xl font-black text-slate-800 dark:text-slate-100">{activeUsers.length}</p>
              <div className="flex items-center gap-2 mt-2 text-[10px] font-bold">
                <span className="text-emerald-600 dark:text-emerald-400">Internal: {totalInternalAktif}</span>
                <span className="text-blue-600 dark:text-blue-400">Eksternal: {totalEksternalAktif}</span>
              </div>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Jam Operasional (30 Hari)</p>
              <p className="text-3xl font-black text-emerald-800 dark:text-emerald-200">{Math.round(totalDurasiJam)} <span className="text-sm font-bold">Jam</span></p>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 inline-block">Akumulasi jam pengujian</span>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-3xl border border-blue-100 dark:border-blue-900/40 shadow-sm">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Penyelesaian Reservasi</p>
              <p className="text-3xl font-black text-blue-800 dark:text-blue-200">{completionRate}%</p>
              <span className="text-[10px] text-blue-700 dark:text-blue-400 font-medium mt-1 inline-block">Rasio sukses pengujian</span>
            </div>

            <div className="bg-purple-50 dark:bg-purple-950/20 p-5 rounded-3xl border border-purple-100 dark:border-purple-900/40 shadow-sm">
              <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1">Total Instrumen Lab</p>
              <p className="text-3xl font-black text-purple-800 dark:text-purple-200">{alatList.length}</p>
              <span className="text-[10px] text-purple-700 dark:text-purple-400 font-medium mt-1 inline-block">Alat terdaftar di katalog</span>
            </div>
          </div>

          {/* VISUALISASI RECHARTS 1: USER & ROLE */}
          <UserDistributionCharts
            statusData={statusChartData}
            roleData={roleChartData}
            totalUsers={usersList.length}
            pendingCount={pendingUsers}
          />

          {/* VISUALISASI RECHARTS 2: TREN BULANAN & TOP ALAT */}
          <TrenReservasiChart
            trendData={monthlyTrendChartData}
            topTools={topToolsChartData}
            currentYear={currentYear}
          />

          {/* VISUALISASI RECHARTS 3: DEMOGRAFI & STATUS ALAT */}
          <DemografiAlatCharts
            statusAlatData={statusAlatChartData}
            jenjangData={jenjangChartData}
            totalAlat={alatList.length}
            totalEksternal={totalEksternalAktif}
          />

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DISTRIBUSI KELRIS & KUOTA BIMBINGAN INTERAKTIF */}
      {/* ========================================================================= */}
      {activeTab === 'kelris' && (
        <KelrisInteractiveSection
          sortedDistribusi={sortedDistribusi}
          kuotaMapData={Object.fromEntries(kuotaMap)}
          masterDataList={masterDataList}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MANAJEMEN DIREKTORI PENGGUNA & FILTERING */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <section className="space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Direktori Pengguna & Hak Akses</h2>
              <p className="text-xs text-slate-400">Kelola status verifikasi akun, ubah role (Admin/User), dan top up poin disiplin periset.</p>
            </div>
            
            {/* FORM FILTERING DIREKTORI */}
            <form method="GET" action="/superadmin" className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <input type="hidden" name="tab" value="users" />
              
              {/* Filter Tipe User */}
              <select
                name="tipe"
                defaultValue={filterTipe}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Tipe Civitas</option>
                <option value="internal">Internal BRIN</option>
                <option value="eksternal">Eksternal / Mahasiswa</option>
              </select>

              {/* Filter Status Akun */}
              <select
                name="status"
                defaultValue={filterStatus}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Status Akun</option>
                <option value="aktif">Status: Aktif</option>
                <option value="pending">Status: Menunggu ACC</option>
                <option value="nonaktif">Status: Nonaktif</option>
                <option value="ditolak">Status: Ditolak</option>
              </select>

              {/* Input Pencarian Nama/Email */}
              <div className="relative flex-1 md:w-56">
                <input 
                  type="text" 
                  name="q" 
                  defaultValue={q} 
                  placeholder="Cari nama/email..." 
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                />
                <svg className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>

              <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer">
                Filter
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 w-1/3">Profil Periset</th>
                    <th className="p-4">Kontak & Instansi</th>
                    <th className="p-4">Poin Disiplin</th>
                    <th className="p-4">Kontrol Hak Akses</th>
                    <th className="p-4 text-center">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {paginatedUsers.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black text-xs shrink-0 ${usr.tipe_user === 'Internal' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'}`}>
                            {usr.nama_lengkap?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{usr.nama_lengkap}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {usr.tipe_user} • <span className="font-semibold text-slate-600 dark:text-slate-300">{usr.role}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{usr.instansi || '-'}</p>
                        <p className="text-[11px] text-slate-400 truncate">{usr.email}</p>
                      </td>

                      <td className="p-4">
                        <TopUpPoinModal 
                          userId={usr.id} 
                          namaUser={usr.nama_lengkap} 
                          poinSaatIni={usr.poin_disiplin} 
                        />
                      </td>

                      <td className="p-4">
                        <UserAccessControls 
                          userId={usr.id} 
                          currentRole={usr.role} 
                          currentStatus={usr.status_akun} 
                          isSelf={usr.id === user.id} 
                        />
                      </td>

                      <td className="p-4 text-center">
                        <UserDetailModal user={usr} />
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINASI */}
            {totalPages > 1 && (
              <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">
                  Menampilkan <strong>{offset + 1}</strong> - <strong>{Math.min(offset + ITEMS_PER_PAGE, totalUsersCount)}</strong> dari <strong>{totalUsersCount}</strong> pengguna
                </span>
                <div className="flex gap-2">
                  <Link href={createPageUrl(Math.max(currentPage - 1, 1))} scroll={false} className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900">Prev</Link>
                  <span className="px-2 text-xs font-bold self-center text-blue-600 dark:text-blue-400">Hal {currentPage} / {totalPages}</span>
                  <Link href={createPageUrl(Math.min(currentPage + 1, totalPages))} scroll={false} className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900">Next</Link>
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
                <p className="text-xs text-rose-700/80 dark:text-rose-500 mb-4">Pesan darurat atau instruksi pada banner publik halaman depan.</p>
                <FormPengumuman dataAwal={pengumuman} />
              </section>

              <section className="bg-purple-50 dark:bg-purple-950/20 p-6 rounded-3xl border border-purple-100 dark:border-purple-900/30">
                <h2 className="text-sm font-bold text-purple-900 dark:text-purple-400 mb-1">⚡ Kebijakan Auto-Approval</h2>
                <p className="text-xs text-purple-700/80 dark:text-purple-500 mb-4">Konfigurasi alur birokrasi persetujuan reservasi secara global.</p>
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