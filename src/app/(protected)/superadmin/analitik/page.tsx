// src/app/(protected)/superadmin/analitik/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import ExportPdfButton from './ExportPdfButton';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Analisis & Intelijen Laboratorium - ORPPLabGK' };

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export default async function DeepAnalyticsPage(props: { searchParams: SearchParams }) {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  // Parse Search Params
  const searchParams = await props.searchParams;
  const period = searchParams?.period || '30d';
  const burnPage = Math.max(Number(searchParams?.burnPage || 1), 1);
  const BURN_ITEMS_PER_PAGE = 9;

  // 2. Query Data Agregasi Lengkap
  const [
    { data: allReservasi },
    { data: allAlat },
    { data: rawUsers },
    { data: allLogStok },
    { data: allStok }
  ] = await Promise.all([
    supabase.from('jadwal_reservasi').select(`
      id, user_id, created_at, waktu_mulai_rencana, waktu_selesai_rencana,
      waktu_mulai_aktual, waktu_selesai_aktual, status_reservasi,
      alat_id, persetujuan_host, persetujuan_admin
    `),
    supabase.from('katalog_alat').select('id, nama_alat, kategori, lokasi, status_operasional'),
    // PERBAIKAN: Hanya mengambil periset dengan status_akun 'Aktif'
    supabase.from('profiles').select('*').eq('status_akun', 'Aktif'),
    supabase.from('log_stok_inventaris').select(`
      id, created_at, perubahan, inventaris_id,
      katalog_inventaris!inner(id, nama_barang, satuan, stok, kategori_kepemilikan)
    `).eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab'),
    supabase.from('katalog_inventaris').select('id, nama_barang, stok, satuan').eq('kategori_kepemilikan', 'Fasilitas Lab')
  ]);

  const reservasi = allReservasi ?? [];
  const alat = allAlat ?? [];
  const users = rawUsers ?? [];
  const logStok = allLogStok ?? [];
  const stokList = allStok ?? [];

  // =========================================================================
  // LOGIKA PERIODE TANGGAL
  // =========================================================================
  const parseToMs = (timeStr?: string | null) => {
    if (!timeStr) return null;
    const d = new Date(timeStr);
    return isNaN(d.getTime()) ? null : d.getTime();
  };

  const now = new Date();
  const nowMs = now.getTime();
  let startDateMs = 0;
  let labelPeriode = '30 Hari Terakhir';
  let faktorHari = 30;

  if (period === '7d') {
    startDateMs = nowMs - (7 * 24 * 60 * 60 * 1000);
    labelPeriode = '7 Hari Terakhir';
    faktorHari = 7;
  } else if (period === 'this_month') {
    const firstDayMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startDateMs = firstDayMonth.getTime();
    labelPeriode = `Bulan Ini (${now.toLocaleString('id-ID', { month: 'long' })})`;
    faktorHari = Math.max(Math.ceil((nowMs - startDateMs) / (1000 * 60 * 60 * 24)), 1);
  } else if (period === 'this_year') {
    const firstDayYear = new Date(now.getFullYear(), 0, 1);
    startDateMs = firstDayYear.getTime();
    labelPeriode = `Tahun Ini (${now.getFullYear()})`;
    faktorHari = Math.max(Math.ceil((nowMs - startDateMs) / (1000 * 60 * 60 * 24)), 1);
  } else if (period === 'all') {
    startDateMs = 0;
    labelPeriode = 'Seluruh Riwayat Data';
    faktorHari = 365;
  } else {
    startDateMs = nowMs - (30 * 24 * 60 * 60 * 1000);
    labelPeriode = '30 Hari Terakhir';
    faktorHari = 30;
  }

  // =========================================================================
  // 1. ANALISIS UTILISASI ALAT
  // =========================================================================
  const KAPASITAS_JAM_DENGAN_FAKTOR = Math.max(Math.round((faktorHari / 30) * 176), 8);
  const alatUtilisasiMap: Record<string, { id: string; nama: string; totalJamAktif: number; sesi: number; kategori: string; lokasi: string; status: string }> = {};

  alat.forEach(a => {
    alatUtilisasiMap[a.id] = {
      id: a.id,
      nama: a.nama_alat,
      totalJamAktif: 0,
      sesi: 0,
      kategori: a.kategori || 'Umum',
      lokasi: a.lokasi || 'Lab',
      status: a.status_operasional
    };
  });

  reservasi.forEach(r => {
    if (r.status_reservasi === 'Selesai' && r.alat_id && alatUtilisasiMap[r.alat_id]) {
      const startMs = parseToMs(r.waktu_mulai_aktual) || parseToMs(r.waktu_mulai_rencana);
      const endMs = parseToMs(r.waktu_selesai_aktual) || parseToMs(r.waktu_selesai_rencana);

      if (startMs && endMs && endMs > startMs && startMs >= startDateMs) {
        const durasiJam = (endMs - startMs) / (1000 * 60 * 60);
        alatUtilisasiMap[r.alat_id].totalJamAktif += durasiJam;
        alatUtilisasiMap[r.alat_id].sesi += 1;
      }
    }
  });

  const allUtilisasiList = Object.values(alatUtilisasiMap).map(item => ({
    ...item,
    utilisasiRate: Math.min(Math.round((item.totalJamAktif / KAPASITAS_JAM_DENGAN_FAKTOR) * 100), 100)
  }));

  const topUtilized = [...allUtilisasiList].sort((a, b) => b.totalJamAktif - a.totalJamAktif).slice(0, 4);
  const underUtilized = [...allUtilisasiList].sort((a, b) => a.totalJamAktif - b.totalJamAktif).slice(0, 4);

  // =========================================================================
  // 2. KESEHATAN ASET
  // =========================================================================
  const totalAlat = alat.length || 1;
  const alatTersedia = alat.filter(a => a.status_operasional === 'Tersedia').length;
  const alatPerbaikan = alat.filter(a => a.status_operasional === 'Perbaikan' || a.status_operasional === 'Rusak').length;
  const uptimeRate = Math.round((alatTersedia / totalAlat) * 100);

  // =========================================================================
  // 3. HEATMAP JAM SIBUK (SENIN - MINGGU)
  // =========================================================================
  const heatmap: number[][] = Array.from({ length: 7 }, () => Array(4).fill(0));
  const namaHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const labelWaktu = ['08:00 - 10:00', '10:00 - 12:00', '13:00 - 15:00', '15:00 - 17:00'];

  reservasi.forEach(r => {
    if (!['Batal', 'Ditolak'].includes(r.status_reservasi)) {
      const startMs = parseToMs(r.waktu_mulai_rencana);
      if (startMs && startMs >= startDateMs) {
        const d = new Date(startMs);
        const dayIdx = (d.getDay() + 6) % 7;
        const jam = d.getHours();

        if (dayIdx >= 0 && dayIdx < 7) {
          let timeBlock = -1;
          if (jam >= 8 && jam < 10) timeBlock = 0;
          else if (jam >= 10 && jam < 12) timeBlock = 1;
          else if (jam >= 13 && jam < 15) timeBlock = 2;
          else if (jam >= 15 && jam <= 17) timeBlock = 3;

          if (timeBlock !== -1) {
            heatmap[dayIdx][timeBlock] += 1;
          }
        }
      }
    }
  });
  const maxHeatmapCell = Math.max(...heatmap.flat(), 1);

  // =========================================================================
  // 4. PEMROSESAN PERISET & KEDISIPLINAN (KHUSUS USER AKTIF)
  // =========================================================================
  const userBatalMap: Record<string, number> = {};
  reservasi.forEach(r => {
    if (r.status_reservasi === 'Batal' && r.user_id) {
      userBatalMap[r.user_id] = (userBatalMap[r.user_id] || 0) + 1;
    }
  });

  // Filter ekstra: memastikan pengguna berstatus 'Aktif'
  const processedUsers = users
    .filter(u => u.status_akun === 'Aktif' || u.status_akun === undefined || u.status_akun === null)
    .map(u => {
      let poin = 100;
      if (u.poin_disiplin !== null && u.poin_disiplin !== undefined && !isNaN(Number(u.poin_disiplin))) {
        poin = Number(u.poin_disiplin);
      } else {
        const totalBatal = userBatalMap[u.id] || 0;
        poin = Math.max(100 - (totalBatal * 10), 0);
      }

      return {
        id: u.id,
        nama_lengkap: u.nama_lengkap || u.email || 'Periset Tanpa Nama',
        instansi: u.instansi || u.asal_kelris || 'PRTPP BRIN',
        tipe_user: u.tipe_user || 'Periset',
        poin_disiplin: poin
      };
    });

  const sortedDisiplinUsers = [...processedUsers].sort((a, b) => b.poin_disiplin - a.poin_disiplin);
  const topDisiplin = sortedDisiplinUsers.slice(0, 6);

  const userPerluEvaluasi = [...processedUsers]
    .filter(u => u.poin_disiplin < 70)
    .sort((a, b) => a.poin_disiplin - b.poin_disiplin);

  const totalPoinDisiplin = processedUsers.reduce((sum, u) => sum + u.poin_disiplin, 0);
  const rataRataPoinDisiplin = processedUsers.length > 0 
    ? Math.round(totalPoinDisiplin / processedUsers.length) 
    : 100;

  // =========================================================================
  // 5. ESTIMASI BURN RATE LOGISTIK & PAGINASI
  // =========================================================================
  const konsumsiMap: Record<string, { nama: string; totalDipakai: number; stokSisa: number; satuan: string }> = {};

  stokList.forEach(s => {
    konsumsiMap[s.id] = { nama: s.nama_barang, totalDipakai: 0, stokSisa: s.stok, satuan: s.satuan };
  });

  logStok.forEach(log => {
    const logMs = parseToMs(log.created_at);
    if (logMs && logMs >= startDateMs && log.inventaris_id && konsumsiMap[log.inventaris_id]) {
      const perubahanNum = Number(log.perubahan) || 0;
      if (perubahanNum < 0) {
        konsumsiMap[log.inventaris_id].totalDipakai += Math.abs(perubahanNum);
      }
    }
  });

  const fullBurnRateList = Object.values(konsumsiMap).map(b => {
    const lajuHarian = b.totalDipakai / (faktorHari || 1);
    const estimasiHariHabis = lajuHarian > 0 ? Math.round(b.stokSisa / lajuHarian) : 999;
    return { ...b, lajuHarian, estimasiHariHabis };
  }).sort((a, b) => a.estimasiHariHabis - b.estimasiHariHabis);

  const totalBurnRateItems = fullBurnRateList.length;
  const totalBurnPages = Math.ceil(totalBurnRateItems / BURN_ITEMS_PER_PAGE) || 1;
  const currentBurnPage = Math.min(burnPage, totalBurnPages);
  const burnStartIndex = (currentBurnPage - 1) * BURN_ITEMS_PER_PAGE;
  const paginatedBurnRate = fullBurnRateList.slice(burnStartIndex, burnStartIndex + BURN_ITEMS_PER_PAGE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 pb-24 transition-colors duration-300">
      
      {/* HEADER UTAMA & NAVIGASI */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link href="/superadmin?tab=analitik" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline mb-2 inline-flex items-center gap-1">
            <span>&larr;</span> Kembali ke Dasbor Superadmin
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Analisis & Intelijen Laboratorium Terpadu
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Visualisasi tingkat lanjut, estimasi utilisasi jam kerja aktual, identifikasi aset idle, dan logistik bahan.
          </p>
        </div>

        {/* TOMBOL PDF & FILTER */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto">
          <ExportPdfButton period={period} />

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700/60 w-full sm:w-auto">
            {[
              { key: '7d', label: '7 Hari' },
              { key: '30d', label: '30 Hari' },
              { key: 'this_month', label: 'Bulan Ini' },
              { key: 'this_year', label: 'Tahun Ini' },
              { key: 'all', label: 'Semua' }
            ].map(p => (
              <Link
                key={p.key}
                href={`/superadmin/analitik?period=${p.key}&burnPage=1`}
                className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-extrabold rounded-xl text-center transition-all ${
                  period === p.key
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {p.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* INDIKATOR AKTIF PERIODE */}
      <div className="flex items-center justify-between bg-blue-50/80 dark:bg-blue-950/30 p-3.5 rounded-2xl border border-blue-100 dark:border-blue-900/40 text-xs text-blue-800 dark:text-blue-300 font-medium">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
          <span>Menampilkan Metrik Data: <strong>{labelPeriode}</strong></span>
        </div>
        <span className="text-[11px] bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800 font-bold">
          {faktorHari} Hari Operasional
        </span>
      </div>

      {/* KPI HEALTH CHECK LAB */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kesiapan Alat (Uptime)</p>
          <p className="text-3xl font-black text-slate-800 dark:text-slate-100">{uptimeRate}%</p>
          <p className="text-[11px] text-emerald-600 font-bold mt-1">{alatTersedia} Siap Pakai • {alatPerbaikan} Dalam Perbaikan</p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/20 p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm">
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Total Jam Operasi Riil</p>
          <p className="text-3xl font-black text-emerald-800 dark:text-emerald-200">
            {Math.round(allUtilisasiList.reduce((sum, a) => sum + a.totalJamAktif, 0))} <span className="text-sm font-bold">Jam</span>
          </p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">Dihitung dari eksekusi jam aktual</p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-3xl border border-blue-100 dark:border-blue-900/40 shadow-sm">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Rata-rata Skor Kepatuhan</p>
          <p className="text-3xl font-black text-blue-800 dark:text-blue-200">
            {rataRataPoinDisiplin} <span className="text-sm font-bold">/ 100</span>
          </p>
          <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-1">Indeks kepatuhan SOP periset aktif</p>
        </div>

        <div className="bg-amber-50 dark:bg-amber-950/20 p-5 rounded-3xl border border-amber-100 dark:border-amber-900/40 shadow-sm">
          <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Bahan Fasilitas Kritis</p>
          <p className="text-3xl font-black text-amber-800 dark:text-amber-200">
            {fullBurnRateList.filter(b => b.estimasiHariHabis <= 14).length} <span className="text-sm font-bold">Barang</span>
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">Estimasi habis dalam &lt; 14 hari</p>
        </div>
      </section>

      {/* SEKSI 1: UTILISASI VS UNDERUTILIZED INSTRUMEN */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* TOP SIBUK */}
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Instrumen Paling Sibuk (High Demand)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Instrumen jam pemakaian tertinggi pada periode terpilih.</p>
              </div>
            </div>

            <div className="space-y-3 mt-4">
              {topUtilized.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 flex justify-between items-center">
                  <div className="min-w-0 pr-4">
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{item.nama}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.lokasi} • {item.sesi} sesi pengujian</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-base font-black text-blue-600 dark:text-blue-400">{Math.round(item.totalJamAktif)} Jam</span>
                    <p className="text-[10px] font-extrabold text-slate-400">{item.utilisasiRate}% Kapasitas</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <details className="group cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
            <summary className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline list-none flex items-center justify-between">
              <span>📋 Lihat Semua Log Utilisasi Alat ({allUtilisasiList.length} Instrumen)</span>
              <span className="group-open:rotate-180 transition-transform">&darr;</span>
            </summary>
            <div className="mt-4 max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {allUtilisasiList.sort((a, b) => b.totalJamAktif - a.totalJamAktif).map((al) => (
                <div key={al.id} className="py-2.5 flex justify-between items-center">
                  <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[220px]">{al.nama}</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100">{al.totalJamAktif.toFixed(1)} Jam ({al.sesi} sesi)</span>
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* UNDERUTILIZED / MANGKRAK */}
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Instrumen Kurang Termanfaatkan (Idle)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Instrumen frekuensi penggunaan rendah yang perlu dievaluasi.</p>
              </div>
            </div>

            <div className="space-y-3 mt-4">
              {underUtilized.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 flex justify-between items-center">
                  <div className="min-w-0 pr-4">
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{item.nama}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.lokasi} • Status: <strong className="text-amber-600">{item.status}</strong></p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-base font-black text-amber-600 dark:text-amber-400">{item.totalJamAktif.toFixed(1)} Jam</span>
                    <p className="text-[10px] font-extrabold text-slate-400">{item.utilisasiRate}% Kapasitas</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <details className="group cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
            <summary className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline list-none flex items-center justify-between">
              <span>⚠️ Lihat Rekapitulasi Alat Idle / Rendah Sesi</span>
              <span className="group-open:rotate-180 transition-transform">&darr;</span>
            </summary>
            <div className="mt-4 max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {allUtilisasiList.filter(a => a.totalJamAktif < 10).map((al) => (
                <div key={al.id} className="py-2.5 flex justify-between items-center">
                  <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[220px]">{al.nama}</span>
                  <span className="font-extrabold text-amber-600">{al.totalJamAktif.toFixed(1)} Jam ({al.sesi} sesi)</span>
                </div>
              ))}
            </div>
          </details>
        </div>

      </section>

      {/* SEKSI 2: HEATMAP JAM SIBUK & KEPATUHAN LENGKAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* HEATMAP JAM & HARI */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Heatmap Kepadatan Jadwal (7 Hari Seminggu)
            </h2>
            <p className="text-xs text-slate-400 mb-6">Pola waktu terpadat pada periode {labelPeriode} termasuk hari libur/lembur.</p>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[360px] space-y-2">
              <div className="grid grid-cols-5 gap-2 text-center text-[10px] font-bold text-slate-400">
                <div>Hari</div>
                {labelWaktu.map((w, i) => <div key={i} title={w}>{w.split(' - ')[0]}</div>)}
              </div>

              {namaHari.map((hari, dIdx) => {
                const isWeekend = dIdx >= 5;

                return (
                  <div key={hari} className="grid grid-cols-5 gap-2 items-center">
                    <span className={`text-xs font-bold ${isWeekend ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300'}`}>
                      {hari} {isWeekend && <span className="text-[9px] font-normal italic">(Libur)</span>}
                    </span>
                    {heatmap[dIdx].map((val, tIdx) => {
                      const intensitas = val / maxHeatmapCell;
                      const bgClass = val === 0 ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' :
                        intensitas < 0.3 ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold' :
                        intensitas < 0.7 ? 'bg-purple-300 dark:bg-purple-800 text-purple-950 dark:text-white font-extrabold' :
                        'bg-purple-600 text-white font-black shadow-sm';

                      return (
                        <div 
                          key={tIdx} 
                          className={`h-9 rounded-xl flex items-center justify-center text-xs transition-transform hover:scale-105 cursor-help ${bgClass}`}
                          title={`${hari} (${labelWaktu[tIdx]}): ${val} Sesi`}
                        >
                          {val > 0 ? val : '-'}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 text-[10px] text-slate-400 font-bold mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span>Rendah</span>
            <span className="w-3 h-3 rounded bg-purple-100 dark:bg-purple-950"></span>
            <span className="w-3 h-3 rounded bg-purple-300 dark:bg-purple-800"></span>
            <span className="w-3 h-3 rounded bg-purple-600"></span>
            <span>Tinggi</span>
          </div>
        </section>

        {/* INDEKS KEPATUHAN PERISET AKTIF */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Budaya & Kedisiplinan Periset
              </h2>
              <p className="text-xs text-slate-400">Monitoring periset teladan dan indikator evaluasi kritis periset aktif.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* KOLOM 1: Top 5 Disiplin */}
              <div className="space-y-2 bg-slate-50/50 dark:bg-slate-800/30 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                <h3 className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  🏆 Top 5 Paling Disiplin
                </h3>
                <div className="space-y-1.5">
                  {topDisiplin.map((u, i) => (
                    <div key={u.id} className="flex justify-between items-center p-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[120px]" title={u.nama_lengkap}>
                        {i + 1}. {u.nama_lengkap}
                      </span>
                      <span className="font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded text-[11px]">
                        ⭐ {u.poin_disiplin}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* KOLOM 2: Membutuhkan Evaluasi < 70 */}
              <div className="space-y-2 bg-rose-50/30 dark:bg-rose-950/10 p-3.5 rounded-2xl border border-rose-100/60 dark:border-rose-900/30">
                <h3 className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
                  ⚠️ Perlu Evaluasi (&lt; 70)
                </h3>
                {userPerluEvaluasi.length > 0 ? (
                  <div className="space-y-1.5">
                    {userPerluEvaluasi.slice(0, 6).map((u, i) => (
                      <div key={u.id} className="flex justify-between items-center p-2 bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-900/40 rounded-xl text-xs">
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[120px]" title={u.nama_lengkap}>
                          {i + 1}. {u.nama_lengkap}
                        </span>
                        <span className="font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded text-[11px]">
                          {u.poin_disiplin} Poin
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center p-3 text-center">
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 italic font-medium">
                      ✓ Seluruh periset aktif memiliki skor baik (&ge; 70).
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>

          <details className="group cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800">
            <summary className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white p-3.5 rounded-2xl text-xs font-bold transition flex items-center justify-between list-none shadow-sm">
              <span className="flex items-center gap-2">
                <span>🛡️</span> Lihat Detail Kepatuhan Seluruh Periset Aktif ({processedUsers.length})
              </span>
              <span className="group-open:rotate-180 transition-transform">&darr;</span>
            </summary>
            
            <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Matriks Skor Kedisiplinan Periset Aktif</span>
                <span className="text-[10px] text-slate-400 font-bold">Standard Skor: 100 Poin</span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
                {sortedDisiplinUsers.map(usr => {
                  const poin = usr.poin_disiplin;
                  const isBaik = poin >= 80;
                  const isSedang = poin >= 70 && poin < 80;

                  return (
                    <div key={usr.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{usr.nama_lengkap}</p>
                        <p className="text-[10px] text-slate-400 truncate">{usr.instansi} • {usr.tipe_user}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`px-2 py-0.5 rounded font-black text-xs ${
                          isBaik ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' :
                          isSedang ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                          'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}>
                          {poin} Poin
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </details>
        </section>

      </div>

      {/* SEKSI 3: ESTIMASI LOGISTIK BAHAN (DENGAN PAGINASI) */}
      <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Estimasi Logistik Bahan Fasilitas Lab (Burn Rate)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Prediksi sisa hari stok sebelum habis berdasarkan laju konsumsi riil pada periode {labelPeriode}.</p>
          </div>
          <span className="text-xs font-bold text-slate-400">
            Total {totalBurnRateItems} Bahan Terdaftar
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedBurnRate.map((b, idx) => {
            const isKritis = b.estimasiHariHabis <= 14;
            const isPeringatan = b.estimasiHariHabis > 14 && b.estimasiHariHabis <= 30;

            return (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">{b.nama}</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">Sisa Stok: <strong className="text-slate-700 dark:text-slate-300">{b.stokSisa} {b.satuan}</strong></p>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${
                    isKritis ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                    isPeringatan ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                    'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  }`}>
                    {b.estimasiHariHabis === 999 ? 'Stok Aman' : `~ ${b.estimasiHariHabis} Hari Lagi`}
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 flex justify-between border-t border-slate-200 dark:border-slate-700/60 pt-2">
                  <span>Konsumsi: <strong>{b.totalDipakai} {b.satuan}</strong></span>
                  <span>Laju: <strong>{b.lajuHarian.toFixed(1)} {b.satuan}</strong>/hari</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* CONTROLLER PAGINASI BURN RATE */}
        {totalBurnPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              Menampilkan {burnStartIndex + 1} - {Math.min(burnStartIndex + BURN_ITEMS_PER_PAGE, totalBurnRateItems)} dari {totalBurnRateItems} bahan
            </span>
            <div className="flex items-center gap-2">
              {currentBurnPage > 1 ? (
                <Link
                  href={`/superadmin/analitik?period=${period}&burnPage=${currentBurnPage - 1}`}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-200"
                >
                  &larr; Prev
                </Link>
              ) : (
                <span className="px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800/50 text-slate-300 dark:text-slate-600 font-bold cursor-not-allowed">
                  &larr; Prev
                </span>
              )}

              <span className="font-extrabold text-slate-800 dark:text-slate-100 px-2">
                {currentBurnPage} / {totalBurnPages}
              </span>

              {currentBurnPage < totalBurnPages ? (
                <Link
                  href={`/superadmin/analitik?period=${period}&burnPage=${currentBurnPage + 1}`}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-200"
                >
                  Next &rarr;
                </Link>
              ) : (
                <span className="px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800/50 text-slate-300 dark:text-slate-600 font-bold cursor-not-allowed">
                  Next &rarr;
                </span>
              )}
            </div>
          </div>
        )}
      </section>

    </div>
  );
}