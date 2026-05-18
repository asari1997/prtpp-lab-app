// src/app/(protected)/superadmin/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import ToggleAcc from './ToggleAcc';
import RoleSelect from './RoleSelect';
import ExportCSVButton from '../../../components/ExportCSVButton';
import FormPengumuman from './FormPengumuman';
import MasterDataPanel from './MasterDataPanel';
import DatabaseExportPanel from './DatabaseExportPanel';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Dasbor Superadmin - PRTPP Lab' };

export default async function SuperadminPage() {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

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

  // A. Angka Cepat (KPI)
  const totalInternal = usersList.filter(u => u.tipe_user === 'Internal').length;
  const totalExternal = usersList.filter(u => u.tipe_user === 'Eksternal').length;
  const pendingUsers = usersList.filter(u => u.status_akun?.includes('Menunggu')).length;

  // B. Distribusi Internal (Kelris) & Eksternal (Jenjang)
  const distInternal = usersList.filter(u => u.tipe_user === 'Internal').reduce((acc, curr) => {
    const kelris = curr.asal_kelris || 'Tidak Ditentukan';
    acc[kelris] = (acc[kelris] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const sortedKelris = Object.entries(distInternal).sort((a, b) => b[1] - a[1]);
  const maxKelris = Math.max(...Object.values(distInternal), 1);

  const distEksternal = usersList.filter(u => u.tipe_user === 'Eksternal').reduce((acc, curr) => {
    const jenjang = curr.jenjang_eksternal || 'Tidak Ditentukan';
    acc[jenjang] = (acc[jenjang] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const sortedJenjang = Object.entries(distEksternal).sort((a, b) => b[1] - a[1]);
  const maxJenjang = Math.max(...Object.values(distEksternal), 1);

  // C. Analitik Top 5 Alat Paling Sibuk
  const toolUsageCount = reservasiList.reduce((acc, curr) => {
    if (curr.status_reservasi === 'Ditolak' || curr.status_reservasi === 'Batal') return acc;
    const alatName = curr.katalog_alat?.nama_alat || 'Alat Telah Dihapus';
    acc[alatName] = (acc[alatName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topTools = Object.entries(toolUsageCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxToolUsage = Math.max(...topTools.map(t => t[1]), 1);

  // D. Analitik Tren Bulanan Reservasi (Tahun Berjalan)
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

  // Ambil Master Data
  const { data: allMasterData } = await supabase.from('master_data').select('*').order('nilai', { ascending: true });
  const masterDataList = allMasterData ?? [];

  // ========================================================

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10 pb-20 transition-colors duration-300">
      
      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Pusat Kendali Superadmin</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">
          Pusat komando pengaturan sistem, analitik penggunaan, dan manajemen akses PRTPP Lab.
        </p>
      </div>

      {/* SEKSI 1: KARTU KPI (Key Performance Indicators) */}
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
          <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1 transition-colors">Peneliti Eksternal</p>
          <p className="text-3xl font-black text-blue-800 dark:text-blue-200 transition-colors">{totalExternal}</p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-900/40 shadow-sm transition-colors duration-300">
          <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1 transition-colors">Menunggu Verifikasi</p>
          <p className="text-3xl font-black text-amber-800 dark:text-amber-200 transition-colors">{pendingUsers}</p>
        </div>
      </section>

      {/* SEKSI 2: ANALITIK DISTRIBUSI PENGGUNA */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
          <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-6 uppercase tracking-wider flex items-center gap-2 transition-colors">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Distribusi Internal (Per Kelris)
          </h2>
          <div className="space-y-4">
            {sortedKelris.map(([nama, jumlah]) => (
              <div key={nama}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 transition-colors">{nama}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold transition-colors">{jumlah} Orang</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2.5 overflow-hidden transition-colors">
                  <div className="bg-emerald-500 dark:bg-emerald-600 h-2.5 rounded-full transition-all duration-1000" style={{ width: `${(jumlah / maxKelris) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
          <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-6 uppercase tracking-wider flex items-center gap-2 transition-colors">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span> Distribusi Eksternal (Per Jenjang)
          </h2>
          <div className="space-y-4">
            {sortedJenjang.map(([nama, jumlah]) => (
              <div key={nama}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 transition-colors">{nama}</span>
                  <span className="text-blue-600 dark:text-blue-400 font-bold transition-colors">{jumlah} Orang</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2.5 overflow-hidden transition-colors">
                  <div className="bg-blue-500 dark:bg-blue-600 h-2.5 rounded-full transition-all duration-1000" style={{ width: `${(jumlah / maxJenjang) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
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
      <section className="mt-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-4">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors">
            <span className="w-1.5 h-6 bg-slate-800 dark:bg-slate-200 rounded-full"></span> Direktori & Manajemen Hak Akses
          </h2>
          <ExportCSVButton data={usersList} filename={`Data_Pengguna_PRTPP_${currentYear}`} label="Unduh Data User (CSV)" />
        </div>
        
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider transition-colors">
                  <th className="p-4">Profil Peneliti</th>
                  <th className="p-4">Kontak</th>
                  <th className="p-4">Status Akun</th>
                  <th className="p-4">Role Akses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
                {usersList.map((usr) => (
                  <tr key={usr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${usr.tipe_user === 'Internal' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'}`}>
                          {usr.nama_lengkap?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-800 dark:text-slate-100 transition-colors">{usr.nama_lengkap}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">{usr.instansi} • {usr.tipe_user === 'Internal' ? usr.asal_kelris : usr.jenjang_eksternal}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-xs text-slate-600 dark:text-slate-300 transition-colors">{usr.email}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium transition-colors">{usr.no_hp || '-'}</p>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                        usr.status_akun === 'Aktif' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50' : 
                        usr.status_akun === 'Nonaktif' ? 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' :
                        'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                      }`}>
                        {usr.status_akun}
                      </span>
                    </td>
                    <td className="p-4 w-48">
                      <RoleSelect userId={usr.id} currentRole={usr.role} isSelf={usr.id === user.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

    </div>
  );
}