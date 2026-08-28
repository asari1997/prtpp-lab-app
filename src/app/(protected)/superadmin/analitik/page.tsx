// src/app/(protected)/superadmin/analitik/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Analisis & Intelijen Laboratorium - ORPPLabGK' };

export default async function DeepAnalyticsPage() {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'superadmin') redirect('/dashboard');

  // 2. Query Data Agregasi Lengkap
  const [
    { data: allReservasi },
    { data: allAlat },
    { data: allUsers },
    { data: allInventarisReq },
    { data: allStok }
  ] = await Promise.all([
    supabase.from('jadwal_reservasi').select(`
      id, created_at, waktu_mulai_rencana, waktu_selesai_rencana,
      waktu_mulai_aktual, waktu_selesai_aktual, status_reservasi,
      alat_id, persetujuan_host, persetujuan_admin,
      profiles!user_id(nama_lengkap, tipe_user, poin_disiplin, instansi)
    `),
    supabase.from('katalog_alat').select('id, nama_alat, kategori, lokasi, status_operasional'),
    supabase.from('profiles').select('id, nama_lengkap, tipe_user, poin_disiplin, status_akun, instansi'),
    supabase.from('pengajuan_inventaris').select(`
      id, created_at, jumlah_diminta, status_pengajuan, barang_id,
      katalog_inventaris!inner(nama_barang, satuan, stok, kategori_kepemilikan)
    `).eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab'),
    supabase.from('katalog_inventaris').select('id, nama_barang, stok, satuan').eq('kategori_kepemilikan', 'Fasilitas Lab')
  ]);

  const reservasi = allReservasi ?? [];
  const alat = allAlat ?? [];
  const users = allUsers ?? [];
  const inventarisReq = allInventarisReq ?? [];
  const stokList = allStok ?? [];

  // =========================================================================
  // HELPER WAKTU & NORMALISASI ZONA WAKTU (GMT+7 vs UTC)
  // =========================================================================
  const parseToMs = (timeStr?: string | null) => {
    if (!timeStr) return null;
    const d = new Date(timeStr);
    return isNaN(d.getTime()) ? null : d.getTime();
  };

  const nowMs = Date.now();
  const tigaPuluhHariLaluMs = nowMs - (30 * 24 * 60 * 60 * 1000);

  // =========================================================================
  // 1. ANALISIS UTILISASI AKTUAL & IDENTIFIKASI IDLE (30 HARI TERAKHIR)
  // Standar: 22 hari kerja x 8 jam = 176 jam kerja operasional lab
  // =========================================================================
  const KAPASITAS_JAM_BULANAN = 176;
  const alatUtilisasiMap: Record<string, { nama: string; totalJamAktif: number; sesi: number; kategori: string; lokasi: string; status: string }> = {};

  alat.forEach(a => {
    alatUtilisasiMap[a.id] = {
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
      // Prioritaskan WAKTU AKTUAL, fallback ke WAKTU RENCANA
      const startMs = parseToMs(r.waktu_mulai_aktual) || parseToMs(r.waktu_mulai_rencana);
      const endMs = parseToMs(r.waktu_selesai_aktual) || parseToMs(r.waktu_selesai_rencana);

      if (startMs && endMs && endMs > startMs && startMs >= tigaPuluhHariLaluMs) {
        const durasiJam = (endMs - startMs) / (1000 * 60 * 60);
        alatUtilisasiMap[r.alat_id].totalJamAktif += durasiJam;
        alatUtilisasiMap[r.alat_id].sesi += 1;
      }
    }
  });

  const allUtilisasiList = Object.values(alatUtilisasiMap).map(item => ({
    ...item,
    utilisasiRate: Math.min(Math.round((item.totalJamAktif / KAPASITAS_JAM_BULANAN) * 100), 100)
  }));

  // Top 4 Alat Paling Sibuk (Overworked / High Demand)
  const topUtilized = [...allUtilisasiList].sort((a, b) => b.totalJamAktif - a.totalJamAktif).slice(0, 4);

  // Top 4 Alat Kurang Termanfaatkan (Underutilized / Idle)
  const underUtilized = [...allUtilisasiList].sort((a, b) => a.totalJamAktif - b.totalJamAktif).slice(0, 4);

  // =========================================================================
  // 2. KESEHATAN ASET & UPTIME ALAT (Reliability Ratio)
  // =========================================================================
  const totalAlat = alat.length || 1;
  const alatTersedia = alat.filter(a => a.status_operasional === 'Tersedia').length;
  const alatPerbaikan = alat.filter(a => a.status_operasional === 'Perbaikan' || a.status_operasional === 'Rusak').length;
  const uptimeRate = Math.round((alatTersedia / totalAlat) * 100);

  // =========================================================================
  // 3. HEATMAP JAM SIBUK (30 HARI TERAKHIR)
  // Hari: 0=Senin, 1=Selasa, 2=Rabu, 3=Kamis, 4=Jumat
  // Waktu: 0=08:00-10:00, 1=10:00-12:00, 2=13:00-15:00, 3=15:00-17:00
  // =========================================================================
  const heatmap: number[][] = Array.from({ length: 5 }, () => Array(4).fill(0));
  const namaHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const labelWaktu = ['08:00 - 10:00', '10:00 - 12:00', '13:00 - 15:00', '15:00 - 17:00'];

  reservasi.forEach(r => {
    if (!['Batal', 'Ditolak'].includes(r.status_reservasi)) {
      const startMs = parseToMs(r.waktu_mulai_rencana);
      if (startMs && startMs >= tigaPuluhHariLaluMs) {
        const d = new Date(startMs);
        const dayIdx = d.getDay() - 1; // 1 (Senin) -> 0
        const jam = d.getHours();

        if (dayIdx >= 0 && dayIdx < 5) {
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
  // 4. KEPATUHAN PERISET: LEADERBOARD DISIPLIN vs PERLU EVALUASI
  // =========================================================================
  const validUsers = users.filter(u => u.status_akun === 'Aktif');
  
  // Top 5 Periset Teladan (Skor Kedisiplinan Tertinggi)
  const topDisiplin = [...validUsers]
    .sort((a, b) => (b.poin_disiplin ?? 100) - (a.poin_disiplin ?? 100))
    .slice(0, 5);

  // Periset yang Membutuhkan Pembinaan (Skor < 70)
  const userPerluEvaluasi = [...validUsers]
    .filter(u => (u.poin_disiplin ?? 100) < 70)
    .sort((a, b) => (a.poin_disiplin ?? 100) - (b.poin_disiplin ?? 100))
    .slice(0, 5);

  // =========================================================================
  // 5. ESTIMASI BURN RATE & LOGISTIK BAHAN (30 Hari Terakhir)
  // =========================================================================
  const konsumsiMap: Record<string, { nama: string; totalDipakai: number; stokSisa: number; satuan: string }> = {};

  stokList.forEach(s => {
    konsumsiMap[s.id] = { nama: s.nama_barang, totalDipakai: 0, stokSisa: s.stok, satuan: s.satuan };
  });

  inventarisReq.forEach(req => {
    if (req.status_pengajuan === 'Selesai' && konsumsiMap[req.barang_id]) {
      const reqMs = parseToMs(req.created_at);
      if (reqMs && reqMs >= tigaPuluhHariLaluMs) {
        konsumsiMap[req.barang_id].totalDipakai += Number(req.jumlah_diminta) || 0;
      }
    }
  });

  const daftarBurnRate = Object.values(konsumsiMap).map(b => {
    const lajuHarian = b.totalDipakai / 30;
    const estimasiHariHabis = lajuHarian > 0 ? Math.round(b.stokSisa / lajuHarian) : 999;
    return { ...b, lajuHarian, estimasiHariHabis };
  }).sort((a, b) => a.estimasiHariHabis - b.estimasiHariHabis).slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10 pb-24 transition-colors duration-300">
      
      {/* HEADER & NAVIGASI KEMBALI */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <Link href="/superadmin?tab=analitik" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline mb-2 inline-block">
            &larr; Kembali ke Dasbor Superadmin
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Analisis & Intelijen Laboratorium Terpadu
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Data operasional berbasis jam aktual, identifikasi aset mangkrak, matriks jam sibuk, dan kesehatan inventaris.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900/50">
            Periode: 30 Hari Terakhir
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* KPI HEALTH CHECK LAB */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kesiapan Alat (Uptime)</p>
          <p className="text-3xl font-black text-slate-800 dark:text-slate-100">{uptimeRate}%</p>
          <p className="text-[11px] text-emerald-600 font-bold mt-1">{alatTersedia} Siap Pakai • {alatPerbaikan} Perbaikan</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950/20 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm">
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Total Jam Operasi Riil</p>
          <p className="text-3xl font-black text-emerald-800 dark:text-emerald-200">
            {Math.round(allUtilisasiList.reduce((sum, a) => sum + a.totalJamAktif, 0))} <span className="text-sm font-bold">Jam</span>
          </p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">Dihitung dari log waktu aktual periset</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-900/40 shadow-sm">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Rata-rata Skor Kepatuhan</p>
          <p className="text-3xl font-black text-blue-800 dark:text-blue-200">
            {Math.round(users.reduce((s, u) => s + (u.poin_disiplin ?? 100), 0) / (users.length || 1))} <span className="text-sm font-bold">/ 100</span>
          </p>
          <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-1">Indeks kepatuhan SOP seluruh periset</p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-900/40 shadow-sm">
          <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Item Bahan Kritis</p>
          <p className="text-3xl font-black text-amber-800 dark:text-amber-200">
            {daftarBurnRate.filter(b => b.estimasiHariHabis <= 14).length} <span className="text-sm font-bold">Bahan</span>
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">Estimasi habis dalam &lt; 14 hari</p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SEKSI 1: UTILISASI VS UNDERUTILIZED INSTRUMEN */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* TOP SIBUK */}
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Instrumen Paling Sibuk (High Demand)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Instrumen dengan utilisasi tinggi yang memerlukan perhatian jadwal pemeliharaan.</p>
          </div>

          <div className="space-y-3">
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

        {/* UNDERUTILIZED / MANGKRAK */}
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Instrumen Kurang Termanfaatkan (Idle)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Instrumen dengan frekuensi pemakaian rendah yang dapat dioptimalkan kembali.</p>
          </div>

          <div className="space-y-3">
            {underUtilized.map((item, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 flex justify-between items-center">
                <div className="min-w-0 pr-4">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">{item.nama}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{item.lokasi} • {item.sesi} sesi pengujian</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-base font-black text-amber-600 dark:text-amber-400">{item.totalJamAktif.toFixed(1)} Jam</span>
                  <p className="text-[10px] font-extrabold text-slate-400">{item.utilisasiRate}% Kapasitas</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* SEKSI 2: HEATMAP JAM SIBUK & KEPATUHAN LENGKAP */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* HEATMAP JAM & HARI */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Heatmap Kepadatan Jadwal Laboratorium
            </h2>
            <p className="text-xs text-slate-400 mb-6">Pola waktu terpadat 30 hari terakhir untuk perencanaan piket dan maintenance.</p>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[400px] space-y-2">
              <div className="grid grid-cols-5 gap-2 text-center text-[10px] font-bold text-slate-400">
                <div>Hari</div>
                {labelWaktu.map((w, i) => <div key={i} title={w}>{w.split(' - ')[0]}</div>)}
              </div>

              {namaHari.map((hari, dIdx) => (
                <div key={hari} className="grid grid-cols-5 gap-2 items-center">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{hari}</span>
                  {heatmap[dIdx].map((val, tIdx) => {
                    const intensitas = val / maxHeatmapCell;
                    const bgClass = val === 0 ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' :
                      intensitas < 0.3 ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold' :
                      intensitas < 0.7 ? 'bg-purple-300 dark:bg-purple-800 text-purple-950 dark:text-white font-extrabold' :
                      'bg-purple-600 text-white font-black shadow-sm';

                    return (
                      <div 
                        key={tIdx} 
                        className={`h-10 rounded-xl flex items-center justify-center text-xs transition-transform hover:scale-105 cursor-help ${bgClass}`}
                        title={`${hari} (${labelWaktu[tIdx]}): ${val} Reservasi`}
                      >
                        {val > 0 ? val : '-'}
                      </div>
                    );
                  })}
                </div>
              ))}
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

        {/* DUA SISI INDEKS KEPATUHAN: TELADAN VS PERLU PERHATIAN */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Budaya & Kedisiplinan Periset
            </h2>
            <p className="text-xs text-slate-400">Monitoring periset teladan dan deteksi dini periset yang perlu evaluasi.</p>
          </div>

          {/* Leaderboard Teladan */}
          <div className="space-y-2">
            <h3 className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              🏆 Top 5 Periset Paling Disiplin
            </h3>
            <div className="space-y-1.5">
              {topDisiplin.map((u, i) => (
                <div key={u.id} className="flex justify-between items-center p-2.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                    {i + 1}. {u.nama_lengkap}
                  </span>
                  <span className="font-black text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-900/50">
                    ⭐ {u.poin_disiplin ?? 100}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Perlu Pembinaan */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider">
              ⚠️ Perlu Pembinaan (Skor &lt; 70)
            </h3>
            {userPerluEvaluasi.length > 0 ? (
              <div className="space-y-1.5">
                {userPerluEvaluasi.map(u => (
                  <div key={u.id} className="flex justify-between items-center p-2.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-xl text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{u.nama_lengkap}</span>
                    <span className="font-black text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800">
                      {u.poin_disiplin} Poin
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-600 italic bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-xl">
                ✓ Seluruh periset mempertahankan reputasi kedisiplinan yang baik.
              </p>
            )}
          </div>
        </section>

      </div>

      {/* ========================================================================= */}
      {/* SEKSI 3: ESTIMASI LOGISTIK BAHAN (BURN RATE) */}
      {/* ========================================================================= */}
      <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Estimasi Logistik Bahan Fasilitas Lab (Burn Rate)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Prediksi sisa hari stok sebelum habis berdasarkan konsumsi riil periset dalam 30 hari.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {daftarBurnRate.map((b, idx) => {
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
                  <span>Konsumsi 30 Hari: <strong>{b.totalDipakai} {b.satuan}</strong></span>
                  <span>Laju: <strong>{b.lajuHarian.toFixed(1)} {b.satuan}</strong>/hari</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}