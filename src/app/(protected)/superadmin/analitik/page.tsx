// src/app/(protected)/superadmin/analitik/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import ExportPdfButton from './ExportPdfButton';
import Link from 'next/link';

// Import Komponen Modular
import KpiCards from './_components/KpiCards';
import EquipmentChartSection from './_components/EquipmentChartSection';
import InteractiveHeatmap from './_components/InteractiveHeatmap';
import PerisetAnalyticsSection from './_components/PerisetAnalyticsSection';
import BurnRateInventorySection from './_components/BurnRateInventorySection';
import ReservationStatusChart from './_components/ReservationStatusChart';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Analisis & Intelijen Laboratorium - ORPPLabGK' };

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export default async function DeepAnalyticsPage(props: { searchParams: SearchParams }) {
  const supabase = await createClient();

  // 1. Proteksi Halaman Superadmin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  // Parse Search Params
  const searchParams = await props.searchParams;
  const period = searchParams?.period || '30d';
  const activeTab = searchParams?.tab || 'all';

  // 2. Query Data Agregasi Supabase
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

  // Logika Periode Waktu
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
  } else {
    startDateMs = nowMs - (30 * 24 * 60 * 60 * 1000);
    labelPeriode = '30 Hari Terakhir';
    faktorHari = 30;
  }

  // 1. Analisis Utilisasi Alat
  const KAPASITAS_JAM_DENGAN_FAKTOR = Math.max(Math.round((faktorHari / 30) * 176), 8);
  const alatUtilisasiMap: Record<string, any> = {};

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

  const allUtilisasiList = Object.values(alatUtilisasiMap).map((item: any) => ({
    ...item,
    utilisasiRate: Math.min(Math.round((item.totalJamAktif / KAPASITAS_JAM_DENGAN_FAKTOR) * 100), 100)
  }));

  // 2. Agregasi Status Reservasi (Untuk Grafik Baru)
  const statusCounts = { Selesai: 0, Disetujui: 0, Batal: 0, Ditolak: 0 };
  reservasi.forEach(r => {
    const startMs = parseToMs(r.waktu_mulai_rencana);
    if (startMs && startMs >= startDateMs) {
      if (r.status_reservasi in statusCounts) {
        statusCounts[r.status_reservasi as keyof typeof statusCounts] += 1;
      }
    }
  });

  const statusChartData = [
    { name: 'Selesai', value: statusCounts.Selesai, color: '#10b981' },
    { name: 'Disetujui / Jalan', value: statusCounts.Disetujui, color: '#3b82f6' },
    { name: 'Dibatalkan', value: statusCounts.Batal, color: '#f59e0b' },
    { name: 'Ditolak', value: statusCounts.Ditolak, color: '#ef4444' }
  ];

  // 3. Kesehatan Aset
  const totalAlat = alat.length || 1;
  const alatTersedia = alat.filter(a => a.status_operasional === 'Tersedia').length;
  const alatPerbaikan = alat.filter(a => a.status_operasional === 'Perbaikan' || a.status_operasional === 'Rusak').length;
  const uptimeRate = Math.round((alatTersedia / totalAlat) * 100);

  // 4. Heatmap Jam Sibuk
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

          if (timeBlock !== -1) heatmap[dayIdx][timeBlock] += 1;
        }
      }
    }
  });

  // 5. Periset & Kedisiplinan
  const userBatalMap: Record<string, number> = {};
  reservasi.forEach(r => {
    if (r.status_reservasi === 'Batal' && r.user_id) {
      userBatalMap[r.user_id] = (userBatalMap[r.user_id] || 0) + 1;
    }
  });

  const processedUsers = users.map(u => {
    let poin = 100;
    if (u.poin_disiplin !== null && u.poin_disiplin !== undefined && !isNaN(Number(u.poin_disiplin))) {
      poin = Number(u.poin_disiplin);
    } else {
      const totalBatal = userBatalMap[u.id] || 0;
      poin = Math.max(100 - (totalBatal * 10), 0);
    }

    return {
      id: u.id,
      nama_lengkap: u.nama_lengkap || u.email || 'Periset',
      instansi: u.instansi || u.asal_kelris || 'PRTPP BRIN',
      tipe_user: u.tipe_user || 'Periset',
      poin_disiplin: poin
    };
  });

  const sortedDisiplinUsers = [...processedUsers].sort((a, b) => b.poin_disiplin - a.poin_disiplin);
  const topDisiplin = sortedDisiplinUsers.slice(0, 5);

  // KORREKSI: Urutkan periset yang perlu evaluasi (< 70) dari poin TERKECIL (misal poin 28 di atas)
  const userPerluEvaluasi = [...processedUsers]
    .filter(u => u.poin_disiplin < 70)
    .sort((a, b) => a.poin_disiplin - b.poin_disiplin);

  const rataRataPoinDisiplin = processedUsers.length > 0
    ? Math.round(processedUsers.reduce((sum, u) => sum + u.poin_disiplin, 0) / processedUsers.length)
    : 100;

  // 6. Burn Rate Inventaris
  const konsumsiMap: Record<string, any> = {};
  stokList.forEach(s => {
    konsumsiMap[s.id] = { nama: s.nama_barang, totalDipakai: 0, stokSisa: s.stok, satuan: s.satuan };
  });

  logStok.forEach(log => {
    const logMs = parseToMs(log.created_at);
    if (logMs && logMs >= startDateMs && log.inventaris_id && konsumsiMap[log.inventaris_id]) {
      const perubahanNum = Number(log.perubahan) || 0;
      if (perubahanNum < 0) konsumsiMap[log.inventaris_id].totalDipakai += Math.abs(perubahanNum);
    }
  });

  const fullBurnRateList = Object.values(konsumsiMap).map((b: any) => {
    const lajuHarian = b.totalDipakai / (faktorHari || 1);
    const estimasiHariHabis = lajuHarian > 0 ? Math.round(b.stokSisa / lajuHarian) : 999;
    return { ...b, lajuHarian, estimasiHariHabis };
  }).sort((a, b) => a.estimasiHariHabis - b.estimasiHariHabis);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 pb-24 transition-colors duration-300">
      
      {/* HEADER UTAMA & NAVIGASI PERIODE */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link href="/superadmin?tab=analitik" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline mb-2 inline-flex items-center gap-1">
            <span>&larr;</span> Dasbor Superadmin
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Analisis & Intelijen Laboratorium Terpadu
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Visualisasi jam kerja aktual, efisiensi aset, heatmap jam sibuk, dan prediksi logistik.
          </p>
        </div>

        {/* TOMBOL EXPORT & FILTER PERIODE WAKTU (RAMAH DARK MODE) */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <ExportPdfButton period={period} />

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700/60 w-full sm:w-auto">
            {[
              { key: '7d', label: '7 Hari' },
              { key: '30d', label: '30 Hari' },
              { key: 'this_month', label: 'Bulan Ini' },
              { key: 'this_year', label: 'Tahun Ini' }
            ].map(p => (
              <Link
                key={p.key}
                href={`/superadmin/analitik?period=${p.key}&tab=${activeTab}`}
                className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-extrabold rounded-xl text-center transition-all ${
                  period === p.key
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {p.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* KPI CARDS RINGKASAN */}
      <KpiCards
        uptimeRate={uptimeRate}
        alatTersedia={alatTersedia}
        alatPerbaikan={alatPerbaikan}
        totalJamOperasi={Math.round(allUtilisasiList.reduce((sum, a) => sum + a.totalJamAktif, 0))}
        rataRataPoinDisiplin={rataRataPoinDisiplin}
        kritisCount={fullBurnRateList.filter(b => b.estimasiHariHabis <= 14).length}
      />

      {/* ANCHOR UNTUK MOBILITY SCROLL AUTOMATION */}
      <div id="analytics-tabs" className="scroll-mt-6"></div>

      {/* TAB NAVIGASI SUB-ANALISIS (DENGAN SCROLL TO ANCHOR) */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto">
        {[
          { id: 'all', label: '📊 Semua Analisis' },
          { id: 'alat', label: '🔬 Utilisasi Alat' },
          { id: 'heatmap', label: '🗓️ Heatmap Kepadatan' },
          { id: 'periset', label: '👥 Kedisiplinan Periset' },
          { id: 'inventaris', label: '📦 Logistik Bahan' }
        ].map(t => (
          <Link
            key={t.id}
            href={`/superadmin/analitik?period=${period}&tab=${t.id}#analytics-tabs`}
            scroll={false}
            className={`pb-3 px-4 text-xs font-extrabold whitespace-nowrap transition-all border-b-2 ${
              activeTab === t.id
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* RENDER KONTEN TAB */}
      {(activeTab === 'all' || activeTab === 'alat') && (
        <EquipmentChartSection allUtilisasiList={allUtilisasiList} />
      )}

      {(activeTab === 'all' || activeTab === 'heatmap' || activeTab === 'periset') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* HEATMAP KEPADATAN */}
          {(activeTab === 'all' || activeTab === 'heatmap') && (
            <div className="lg:col-span-7">
              <InteractiveHeatmap heatmap={heatmap} namaHari={namaHari} labelWaktu={labelWaktu} labelPeriode={labelPeriode} />
            </div>
          )}

          {/* DISTRIBUSI STATUS RESERVASI (Tampil di Tab 'all' & 'heatmap') */}
          {(activeTab === 'all' || activeTab === 'heatmap') && (
            <div className="lg:col-span-5">
              <ReservationStatusChart data={statusChartData} />
            </div>
          )}

          {/* ANALISIS PERISET */}
          {(activeTab === 'all' || activeTab === 'periset') && (
            <div className="lg:col-span-12">
              <PerisetAnalyticsSection topDisiplin={topDisiplin} userPerluEvaluasi={userPerluEvaluasi} sortedDisiplinUsers={sortedDisiplinUsers} />
            </div>
          )}
        </div>
      )}

      {(activeTab === 'all' || activeTab === 'inventaris') && (
        <BurnRateInventorySection
          fullBurnRateList={fullBurnRateList}
          totalBurnRateItems={fullBurnRateList.length}
          period={period}
          labelPeriode={labelPeriode}
        />
      )}

    </div>
  );
}