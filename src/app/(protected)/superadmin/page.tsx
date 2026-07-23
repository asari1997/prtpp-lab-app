// src/app/(protected)/superadmin/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ToggleAcc from './ToggleAcc';
import FormPengumuman from './FormPengumuman';
import MasterDataPanel from './MasterDataPanel';
import DatabaseExportPanel from './DatabaseExportPanel';
import UserAccessControls from './UserAccessControls';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Dasbor Superadmin - PRTPP Lab' };

export default async function SuperadminPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  // =========================================================================
  // SETUP PENCARIAN & PAGINASI
  // =========================================================================
  const searchParams = await props.searchParams;
  const q = searchParams?.q?.toLowerCase() || '';
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;

  // 2. Ambil Data Sistem & Pengumuman
  const { data: setting } = await supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single();
  const isWajibAcc = setting?.wajib_acc_admin ?? true;
  const { data: pengumuman } = await supabase.from('pengumuman_global').select('*').eq('id', 1).single();

  // 3. Ambil Semua Data (User & Reservasi)
  const { data: allUsers } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  const usersList = allUsers ?? [];

  const { data: allReservasi } = await supabase.from('jadwal_reservasi').select('*, katalog_alat(nama_alat)');
  const reservasiList = allReservasi ?? [];

  // ================= LOGIKA ANALITIK DATA =================

  // A. Angka Cepat (KPI) - Menggunakan includes agar lebih aman terhadap variasi input DB
  const totalInternal = usersList.filter(u => u.tipe_user?.toLowerCase().includes('internal')).length;
  const totalExternal = usersList.filter(u => u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa')).length;
  const pendingUsers = usersList.filter(u => u.status_akun?.includes('Menunggu')).length;

  // B. PEMETAAN KUOTA (Internal & Eksternal per Kelris)
  // Buat kamus pemetaan Host ID ke Kelris-nya
  const kelrisMap = new Map();
  usersList.forEach(u => {
    if (u.tipe_user?.toLowerCase().includes('internal')) {
      kelrisMap.set(u.id, u.asal_kelris || 'Tidak Ditentukan');
    }
  });

  type KelrisStats = {
    internal: number;
    eksternalTotal: number;
    rincianEksternal: Record<string, number>;
  };
  const distribusiKelris: Record<string, KelrisStats> = {};

  usersList.forEach(u => {
    const isInternal = u.tipe_user?.toLowerCase().includes('internal');
    const isEksternal = u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa');

    let kelris = 'Tidak Ditentukan / Tanpa Host';
    
    if (isInternal) {
      kelris = u.asal_kelris || 'Tidak Ditentukan';
    } else if (isEksternal) {
      // Cari kelris dari Host ID. Jika tidak ada host_id, masukkan ke Belum Ada Host.
      kelris = u.host_id ? (kelrisMap.get(u.host_id) || 'Host Tidak Ditemukan') : 'Belum Ada Host / Eksternal Mandiri';
    } else {
      return; // Abaikan jika tipe user kosong
    }

    if (!distribusiKelris[kelris]) {
      distribusiKelris[kelris] = { internal: 0, eksternalTotal: 0, rincianEksternal: {} };
    }

    if (isInternal) {
      distribusiKelris[kelris].internal += 1;
    } else if (isEksternal) {
      distribusiKelris[kelris].eksternalTotal += 1;
      const jenjang = u.jenjang_eksternal || 'Lainnya';
      distribusiKelris[kelris].rincianEksternal[jenjang] = (distribusiKelris[kelris].rincianEksternal[jenjang] || 0) + 1;
    }
  });

  // Urutkan tabel dari Kelris dengan total anggota bimbingan terbanyak
  const sortedDistribusi = Object.entries(distribusiKelris).sort((a, b) => {
    const totalA = a[1].internal + a[1].eksternalTotal;
    const totalB = b[1].internal + b[1].eksternalTotal;
    return totalB - totalA;
  });

  // C. Analitik Alat
  const toolUsageCount = reservasiList.reduce((acc, curr) => {
    if (curr.status_reservasi === 'Ditolak' || curr.status_reservasi === 'Batal') return acc;
    const alatName = curr.katalog_alat?.nama_alat || 'Alat Telah Dihapus';
    acc[alatName] = (acc[alatName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topTools = Object.entries(toolUsageCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxToolUsage = Math.max(...topTools.map(t => t[1]), 1);

  const currentYear = new Date().getFullYear();
  const monthlyTrend = new Array(12).fill(0);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

  reservasiList.forEach(req => {
    if (req.status_reservasi === 'Ditolak' || req.status_reservasi === 'Batal') return;
    if (req.waktu_mulai_rencana) {
      const date = new Date(req.waktu_mulai_rencana);
      if (date.getFullYear() === currentYear) {
        monthlyTrend[date.getMonth()] += 1;
      }
    }
  });
  const maxMonthly = Math.max(...monthlyTrend, 1);

  const { data: allMasterData } = await supabase.from('master_data').select('*').order('nilai', { ascending: true });
  const masterDataList = allMasterData ?? [];

  // ================= FILTER & PAGINASI UNTUK TABEL =================
  const filteredUsers = usersList.filter(u => 
    u.nama_lengkap?.toLowerCase().includes(q) || 
    u.email?.toLowerCase().includes(q)
  );

  const totalUsersCount = filteredUsers.length;
  const totalPages = Math.ceil(totalUsersCount / ITEMS_PER_PAGE) || 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUsers = filteredUsers.slice(offset, offset + ITEMS_PER_PAGE);

  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('page', pageNumber.toString());
    return `/superadmin?${params.toString()}#direktori`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10 pb-20 transition-colors duration-300">
      
      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Pusat Kendali Superadmin</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">
          Pusat komando pengaturan sistem, analitik penggunaan, dan manajemen akses PRTPP Lab.
        </p>
      </div>

      {/* SEKSI 1: KARTU KPI */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1 transition-colors">Total Pengguna</p>
          <p className="text-3xl font-black text-slate-800 dark:text-slate-100 transition-colors">{usersList.length}</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm transition-colors duration-300">
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1 transition-colors">Periset Internal</p>
          <p className="text-3xl font-black text-emerald-800 dark:text-emerald-200 transition-colors">{totalInternal}</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-950/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-900/40 shadow-sm transition-colors duration-300">
          <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1 transition-colors">Periset Eksternal</p>
          <p className="text-3xl font-black text-blue-800 dark:text-blue-200 transition-colors">{totalExternal}</p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-900/40 shadow-sm transition-colors duration-300">
          <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1 transition-colors">Menunggu Verifikasi</p>
          <p className="text-3xl font-black text-amber-800 dark:text-amber-200 transition-colors">{pendingUsers}</p>
        </div>
      </section>

      {/* SEKSI 2: TABEL PEMETAAN KUOTA KELRIS (PENGGANTI DUA KARTU SEBELUMNYA) */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-end bg-slate-50/50 dark:bg-slate-900">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2 transition-colors">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Pemetaan Kuota Periset (Per Kelris)
            </h2>
            <p className="text-xs text-slate-500 mt-1.5">Distribusi peneliti internal dan rasio bimbingan periset eksternal untuk evaluasi kuota lab.</p>
          </div>
        </div>
        
        {/* Kontainer Max-Height agar tabel bisa discroll tanpa membuat halaman memanjang */}
        <div className="max-h-[450px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white dark:bg-slate-800/80 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Kelompok Riset</th>
                <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center w-24">Internal</th>
                <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center w-24">Eksternal</th>
                <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Rincian Eksternal (Jenjang)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {sortedDistribusi.map(([kelris, data]) => (
                <tr key={kelris} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 text-sm font-bold text-slate-700 dark:text-slate-200">
                    {kelris}
                  </td>
                  <td className="p-4 text-center">
                    <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-md text-xs border border-emerald-200 dark:border-emerald-900/50">
                      {data.internal}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-bold px-2.5 py-1 rounded-md text-xs border border-blue-200 dark:border-blue-900/50">
                      {data.eksternalTotal}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(data.rincianEksternal).length > 0 ? (
                        Object.entries(data.rincianEksternal).map(([jenjang, jml]) => (
                          <span key={jenjang} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 font-medium">
                            {jenjang}: <strong className="ml-1 text-slate-800 dark:text-slate-100">{jml}</strong>
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] italic text-slate-400 dark:text-slate-500">-</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SEKSI 3: ANALITIK PENGGUNAAL ALAT & TREN */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Top 5 Instrumen Teratas */}
        <div className="bg-indigo-900 dark:bg-indigo-950 p-6 rounded-3xl border border-indigo-800 dark:border-indigo-900 shadow-sm text-white relative overflow-hidden transition-colors duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <h2 className="text-sm font-extrabold text-indigo-200 dark:text-indigo-400 mb-6 uppercase tracking-wider flex items-center gap-2 transition-colors">
            <span className="w-2 h-2 rounded-full bg-indigo-400"></span> Top 5 Instrumen Paling Sering Digunakan
          </h2>
          <div className="space-y-5 relative z-10">
            {topTools.map(([nama, jumlah], idx) => (
              <div key={nama}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-bold">{idx + 1}. {nama}</span>
                  <span className="text-indigo-300 dark:text-indigo-400 font-bold transition-colors">{jumlah} Reservasi</span>
                </div>
                <div className="w-full bg-indigo-950 dark:bg-slate-950 rounded-full h-2 overflow-hidden transition-colors">
                  <div className="bg-indigo-400 dark:bg-indigo-500 h-2 rounded-full transition-all duration-1000" style={{ width: `${(jumlah / maxToolUsage) * 100}%` }}></div>
                </div>
              </div>
            ))}
            {topTools.length === 0 && <p className="text-xs text-indigo-400 dark:text-indigo-500 italic transition-colors">Belum ada riwayat penggunaan alat.</p>}
          </div>
        </div>

        {/* Tren Bulanan Reservasi */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors duration-300">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-2 uppercase tracking-wider flex items-center gap-2 transition-colors">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span> Tren Reservasi Lab ({currentYear})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 transition-colors">Total frekuensi pemesanan instrumen per bulan.</p>
          </div>
          
          <div className="h-48 flex items-end justify-between gap-1 sm:gap-2 mt-auto">
            {monthlyTrend.map((count, idx) => (
              <div key={idx} className="flex flex-col items-center flex-1 h-full justify-end group">
                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {count}
                </span>
                <div 
                  className="w-full bg-purple-500 dark:bg-purple-600 rounded-t-md transition-all duration-1000 min-h-[4px]" 
                  style={{ height: `${(count / maxMonthly) * 100}%` }}
                ></div>
                <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-2 uppercase transition-colors">
                  {monthNames[idx]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SEKSI 4: PENGATURAN GLOBAL & MASTER DATA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-1 flex flex-col gap-8">
          <section className="bg-rose-50 dark:bg-rose-950/20 p-6 rounded-3xl border border-rose-100 dark:border-rose-900/30 flex-1 transition-colors duration-300">
            <h2 className="text-lg font-bold text-rose-900 dark:text-rose-400 mb-2 flex items-center gap-2 transition-colors">
              <span className="w-1.5 h-6 bg-rose-600 dark:bg-rose-500 rounded-full"></span> Siaran Pengumuman
            </h2>
            <p className="text-xs text-rose-700 dark:text-rose-500 mb-5 transition-colors">Pesan darurat untuk semua pengguna.</p>
            <FormPengumuman dataAwal={pengumuman} />
          </section>

          <section className="bg-purple-50 dark:bg-purple-950/20 p-6 rounded-3xl border border-purple-100 dark:border-purple-900/30 flex-1 transition-colors duration-300">
            <h2 className="text-lg font-bold text-purple-900 dark:text-purple-400 mb-2 flex items-center gap-2 transition-colors">
              <span className="w-1.5 h-6 bg-purple-600 dark:bg-purple-500 rounded-full"></span> Otomatisasi (Global)
            </h2>
            <p className="text-xs text-purple-700 dark:text-purple-500 mb-5 transition-colors">Konfigurasi birokrasi persetujuan.</p>
            <ToggleAcc isWajibAcc={isWajibAcc} />
          </section>
        </div>

        <div className="lg:col-span-2">
          <MasterDataPanel initialData={masterDataList} />
        </div>
        
      </div>

      {/* SEKSI 5: EKSPOR DATABASE */}
      <section className="mt-8">
        <DatabaseExportPanel />
      </section>

      {/* SEKSI 6: DIREKTORI PENGGUNA */}
      <section id="direktori" className="mt-8 scroll-mt-28">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-4">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors">
            <span className="w-1.5 h-6 bg-slate-800 dark:bg-slate-200 rounded-full"></span> Direktori & Manajemen Hak Akses
          </h2>
          
          <form method="GET" action="/superadmin#direktori" className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <input 
                type="text" 
                name="q" 
                defaultValue={q} 
                placeholder="Cari nama atau email..." 
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              />
              <svg className="w-4 h-4 text-slate-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>
            <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors">
              Cari
            </button>
            {q && (
              <Link href="/superadmin#direktori" className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors" title="Hapus Filter">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              </Link>
            )}
          </form>
        </div>
        
        {paginatedUsers.length > 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider transition-colors">
                    <th className="p-4 w-2/5 min-w-[200px]">Profil Periset</th>
                    <th className="p-4 w-1/4 min-w-[150px]">Kontak</th>
                    <th className="p-4 w-auto min-w-[250px]">Manajemen Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
                  {paginatedUsers.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors shrink-0 ${usr.tipe_user === 'Internal' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'}`}>
                            {usr.nama_lengkap?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 dark:text-slate-100 transition-colors truncate">{usr.nama_lengkap}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors truncate">{usr.instansi} • {usr.tipe_user === 'Internal' ? usr.asal_kelris : usr.jenjang_eksternal}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="text-xs text-slate-600 dark:text-slate-300 transition-colors truncate">{usr.email}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium transition-colors">{usr.no_hp || '-'}</p>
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
              <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between transition-colors">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Menampilkan <span className="font-bold text-slate-700 dark:text-slate-300">{offset + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-300">{Math.min(offset + ITEMS_PER_PAGE, totalUsersCount)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-300">{totalUsersCount}</span> pengguna
                </span>
                
                <div className="flex gap-2">
                  {currentPage > 1 ? (
                    <Link href={createPageUrl(currentPage - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors">
                      &larr; Prev
                    </Link>
                  ) : (
                    <button disabled className="px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs font-bold bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 cursor-not-allowed transition-colors">
                      &larr; Prev
                    </button>
                  )}

                  <div className="flex items-center px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                    Hal {currentPage} / {totalPages}
                  </div>

                  {currentPage < totalPages ? (
                    <Link href={createPageUrl(currentPage + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors">
                      Next &rarr;
                    </Link>
                  ) : (
                    <button disabled className="px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs font-bold bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 cursor-not-allowed transition-colors">
                      Next &rarr;
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-1 transition-colors">Tidak ada pengguna yang cocok dengan pencarian.</p>
          </div>
        )}
      </section>

    </div>
  );
}