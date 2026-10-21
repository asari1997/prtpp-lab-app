// src/app/api/superadmin/analitik/pdf-data/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') || 'preset';
  const period = searchParams.get('period') || '30d';
  const month = searchParams.get('month');
  const year = searchParams.get('year') || '2026';
  const customStartDate = searchParams.get('startDate');
  const customEndDate = searchParams.get('endDate');

  const supabase = await createClient();

  // 1. Fetch Data Utama
  const [{ data: reservasi }, { data: alat }, { data: profiles }, { data: setting }] = await Promise.all([
    supabase
      .from('jadwal_reservasi')
      .select('*, pemohon:profiles!user_id(*), host:profiles!host_id(*)'),
    supabase.from('katalog_alat').select('id, nama_alat, kategori, lokasi, status_operasional'),
    supabase.from('profiles').select('id, asal_kelris, tipe_user'),
    supabase.from('pengaturan_sistem').select('nama_kepala_lab, nip_kepala_lab').eq('id', 1).maybeSingle()
  ]);

  // Data Kepala / Koordinator Lab Dinamis
  const namaKepalaLab = setting?.nama_kepala_lab || "Khoirun Nisa, S.Si., M.Sc., Ph.D.";
  const nipKepalaLab = setting?.nip_kepala_lab || "19790714 200212 2 002";

  // 2. Dapatkan Lokasi Lab Dinamis
  const dynamicLocations = Array.from(
    new Set(alat?.map(a => a.lokasi?.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const lokasiLabList = dynamicLocations.length > 0 ? dynamicLocations : ['Laboratorium Utama'];

  // 3. Tentukan Rentang Tanggal berdasarkan Mode
  let startDate = new Date();
  let endDate = new Date();
  let periodLabel = '';

  if (mode === 'monthly' && month) {
    startDate = new Date(Number(year), Number(month) - 1, 1);
    endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);
    periodLabel = `${startDate.toLocaleString('id-ID', { month: 'long' })} ${year}`;
  } else if (mode === 'custom_range' && customStartDate && customEndDate) {
    startDate = new Date(`${customStartDate}T00:00:00`);
    endDate = new Date(`${customEndDate}T23:59:59`);
    const opt: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
    periodLabel = `${startDate.toLocaleDateString('id-ID', opt)} - ${endDate.toLocaleDateString('id-ID', opt)}`;
  } else {
    if (period === '7d') {
      startDate.setDate(endDate.getDate() - 7);
      periodLabel = '7 Hari Terakhir';
    } else if (period === 'this_month') {
      startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
      periodLabel = `Bulan ${endDate.toLocaleString('id-ID', { month: 'long' })} ${endDate.getFullYear()}`;
    } else if (period === 'this_year') {
      startDate = new Date(endDate.getFullYear(), 0, 1);
      periodLabel = `Tahun ${endDate.getFullYear()}`;
    } else {
      startDate.setDate(endDate.getDate() - 30);
      periodLabel = '30 Hari Terakhir';
    }
  }

  // Hitung Hari Kerja (Senin s/d Jumat) dalam rentang tanggal
  let totalHariKerja = 0;
  let cur = new Date(startDate);
  while (cur <= endDate) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) totalHariKerja++;
    cur.setDate(cur.getDate() + 1);
  }
  totalHariKerja = Math.max(totalHariKerja, 1);

  // Total Kelris Terdaftar di Sistem
  const totalKelrisSet = new Set(profiles?.map(p => p.asal_kelris).filter(Boolean));
  const totalKelrisTerdaftar = totalKelrisSet.size || 21;

  // Filter reservasi yang masuk dalam rentang tanggal laporan
  const filteredReservasi = (reservasi || []).filter(r => {
    const startMs = new Date(r.waktu_mulai_rencana).getTime();
    return startMs >= startDate.getTime() && startMs <= endDate.getTime();
  });

  // 4. Kalkulasi Agregasi Per Lokasi Lab
  const locationsData = lokasiLabList.map(namaLokasi => {
    const alatDiLokasi = alat?.filter(a => a.lokasi?.trim() === namaLokasi) || [];
    
    // Status Operasional
    const statusTersedia = alatDiLokasi.filter(a => a.status_operasional === 'Tersedia').length;
    const statusPerbaikan = alatDiLokasi.filter(a => a.status_operasional === 'Perbaikan').length;
    const statusRusak = alatDiLokasi.filter(a => a.status_operasional === 'Rusak').length;

    // KAPASITAS MAKSIMAL DILOKASI: HANYA DIHITUNG DARI ALAT BERSTATUS 'TERSEDIA'
    const kapasitasJamMaxLokasi = totalHariKerja * 7.5 * statusTersedia;

    let realisasiJamLokasi = 0;
    const kelrisAktifSet = new Set<string>();

    // Rincian Detail per Alat untuk Lampiran PDF
    const daftarAlatDetailed = alatDiLokasi.map(instrument => {
      // Kapasitas 1 Alat (jika Alat Tersedia = Max Hari Kerja * 7.5 Jam, jika Perbaikan/Rusak = 0 Jam)
      const isAvailable = instrument.status_operasional === 'Tersedia';
      const kapasitasMaxAlat = isAvailable ? (totalHariKerja * 7.5) : 0;

      let totalJamBooking = 0;
      let totalJamRealisasi = 0;

      filteredReservasi.forEach(r => {
        if (r.alat_id === instrument.id) {
          const startMs = new Date(r.waktu_mulai_rencana).getTime();
          const endMs = new Date(r.waktu_selesai_rencana).getTime();

          if (endMs > startMs) {
            const durasiBooking = (endMs - startMs) / (1000 * 60 * 60);
            totalJamBooking += durasiBooking;

            // Jam Realisasi hanya jika reservasi berstatus 'Selesai'
            if (r.status_reservasi === 'Selesai') {
              const startAktualMs = new Date(r.waktu_mulai_aktual || r.waktu_mulai_rencana).getTime();
              const endAktualMs = new Date(r.waktu_selesai_aktual || r.waktu_selesai_rencana).getTime();
              const durasiRealisasi = (endAktualMs - startAktualMs) / (1000 * 60 * 60);
              
              totalJamRealisasi += durasiRealisasi;
              realisasiJamLokasi += durasiRealisasi;

              // Identifikasi Kelris Pengguna
              const pemohon = r.pemohon;
              const host = r.host;
              const kelris = pemohon?.tipe_user?.toLowerCase().includes('eksternal')
                ? host?.asal_kelris
                : pemohon?.asal_kelris;

              if (kelris) kelrisAktifSet.add(kelris);
            }
          }
        }
      });

      // Hitung Rasio Utilisasi Realisasi terhadap Kapasitas Maksimal Alat
      const rasio = kapasitasMaxAlat > 0 ? (totalJamRealisasi / kapasitasMaxAlat) * 100 : 0;

      let keteranganUtilisasi = 'Rendah';
      if (!isAvailable) {
        keteranganUtilisasi = instrument.status_operasional === 'Perbaikan' ? 'Perbaikan (Pemeliharaan)' : 'Rusak (Non-Aktif)';
      } else if (rasio > 85) {
        keteranganUtilisasi = 'Sangat Tinggi (Optimalisasi Ekstrem)';
      } else if (rasio >= 40) {
        keteranganUtilisasi = 'Optimal (Sesuai Target)';
      } else {
        keteranganUtilisasi = 'Rendah (Pemanfaatan Minim)';
      }

      return {
        id: instrument.id,
        nama_alat: instrument.nama_alat,
        kategori: instrument.kategori || 'Instrumen Lab',
        status_alat: instrument.status_operasional || 'Tersedia',
        kapasitas_max_jam: Math.round(kapasitasMaxAlat),
        total_jam_booking: Math.round(totalJamBooking),
        total_jam_realisasi: Math.round(totalJamRealisasi),
        rasio_utilisasi: rasio.toFixed(1) + '%',
        keterangan_utilisasi: keteranganUtilisasi
      };
    });

    return {
      nama_lokasi: namaLokasi,
      jumlah_alat: alatDiLokasi.length,
      status_tersedia: statusTersedia,
      status_perbaikan: statusPerbaikan,
      status_rusak: statusRusak,
      kapasitas_jam_max: Math.round(kapasitasJamMaxLokasi),
      realisasi_jam: Math.round(realisasiJamLokasi),
      total_kelris_terdaftar: totalKelrisTerdaftar,
      kelris_aktif_list: Array.from(kelrisAktifSet),
      daftar_alat_detailed: daftarAlatDetailed
    };
  });

  return NextResponse.json({
    success: true,
    periodLabel,
    totalHariKerja,
    namaKepalaLab,
    nipKepalaLab,
    locationsData
  });
}