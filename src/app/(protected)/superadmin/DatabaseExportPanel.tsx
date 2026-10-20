// src/app/(protected)/superadmin/DatabaseExportPanel.tsx
'use client';

import { useState } from 'react';
import { createClient } from '../../../lib/supabase/client';
import { Download, Database, Loader2 } from 'lucide-react';

const TABLES = [
  { table: 'profiles', label: 'Data Pengguna (Profiles)' },
  { table: 'jadwal_reservasi', label: 'Jadwal Reservasi' },
  { table: 'logbook_penggunaan', label: 'Logbook Penggunaan Alat' },
  { table: 'laporan_k3', label: 'Laporan Insiden K3' },
  { table: 'pengajuan_bebas_lab', label: 'Surat Bebas Lab' }, // <- Disesuaikan nama tabel
  { table: 'pengajuan_inventaris', label: 'Permintaan Bahan/Inventaris' },
  { table: 'pengajuan_lembur', label: 'Pengajuan Lembur' },
  { table: 'pengajuan_perpanjangan', label: 'Perpanjangan Riset' },
  { table: 'katalog_alat', label: 'Katalog Alat' },
  { table: 'katalog_inventaris', label: 'Katalog Bahan & Inventaris' },
];

export default function DatabaseExportPanel() {
  const [loadingTable, setLoadingTable] = useState<string | null>(null);
  const [supabase] = useState(() => createClient());

  const formatKeWIB = (isoString: string | null) => {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;
    return date.toLocaleString('id-ID', { 
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).replace(/\./g, ':'); 
  };

  const convertToCSV = (objArray: any[]) => {
    if (objArray.length === 0) return '';
    const headers = Object.keys(objArray[0]);
    const csvRows = [];
    
    csvRows.push(headers.join(','));

    for (const row of objArray) {
      const values = headers.map(header => {
        let val = row[header];
        if (val === null || val === undefined) return '""';
        const stringVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
        return `"${stringVal.replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }
    return csvRows.join('\r\n');
  };

  const handleExport = async (tableName: string, label: string) => {
    setLoadingTable(tableName);
    try {
      const res = await fetch(`/api/superadmin/export?table=${tableName}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.message);
      }

      const data = json.data;
      const profilesMap = json.profilesMap || {};

      if (!data || data.length === 0) {
        alert(`Tabel ${label} masih kosong.`);
        setLoadingTable(null);
        return;
      }

      const cleanData = data.map((row: any) => {
        switch(tableName) {
          case 'profiles':
            return {
              'Nama Lengkap': row.nama_lengkap,
              'Tipe User': row.tipe_user,
              'Status Akun': row.status_akun,
              'No. WhatsApp': row.no_hp,
              'Email': row.email,
              'NIP / NIK': row.nip || row.nim_nik || '-',
              'Kelompok Riset': row.asal_kelris || '-',
              'Instansi / Univ': row.instansi || '-',
              'Jenjang': row.jenjang_eksternal || '-',
              'Prodi': row.program_studi || '-',
              'Peneliti Pendamping (Host)': row.host?.nama_lengkap || '-',
              'Poin Disiplin': row.poin_disiplin || 0,
              'Sertifikat K3': row.lulus_k3 ? 'Lulus' : 'Belum',
              'Waktu Registrasi (WIB)': formatKeWIB(row.created_at)
            };

          case 'jadwal_reservasi':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Instansi': row.pemohon?.instansi || '-',
              'Nama Alat': row.katalog_alat?.nama_alat || '-',
              'Lokasi Alat': row.katalog_alat?.lokasi || '-',
              'Pendamping (Host)': row.host?.nama_lengkap || '-',
              'Status Reservasi': row.status_reservasi,
              'Waktu Mulai Pengajuan (WIB)': formatKeWIB(row.waktu_mulai_rencana),
              'Waktu Selesai Pengajuan (WIB)': formatKeWIB(row.waktu_selesai_rencana),
              'Waktu Mulai Aktual (WIB)': formatKeWIB(row.waktu_mulai_aktual),
              'Waktu Selesai Aktual (WIB)': formatKeWIB(row.waktu_selesai_aktual),
              'Penilaian Kondisi Alat': row.rating_alat || '-',
              'Penilaian Layanan': row.rating_layanan || '-',
              'Saran & Masukan': row.ulasan_teks || '-'
            };

          case 'logbook_penggunaan': {
            const resv = row.jadwal_reservasi;
            const tglMulai = resv?.waktu_mulai_aktual || resv?.waktu_mulai_rencana;
            const tglSelesai = resv?.waktu_selesai_aktual || resv?.waktu_selesai_rencana;

            return {
              'Nama Pemohon': resv?.pemohon?.nama_lengkap || '-',
              'Instansi Pemohon': resv?.pemohon?.instansi || '-',
              'Nama Alat': resv?.katalog_alat?.nama_alat || '-',
              'Lokasi Alat': resv?.katalog_alat?.lokasi || '-',
              'Jadwal Pemakaian': `${formatKeWIB(tglMulai)} s/d ${formatKeWIB(tglSelesai)}`,
              'Kondisi Alat Awal': row.kondisi_awal,
              'Kondisi Alat Akhir': row.kondisi_akhir,
              'Catatan / Kendala': row.catatan_kendala || '-',
              'Parameter Spesifik Alat': row.parameter_alat ? Object.entries(row.parameter_alat).map(([k, v]) => `${k}: ${v}`).join(' | ') : '-',
              'Waktu Pengisian Logbook (WIB)': formatKeWIB(row.created_at)
            };
          }

          case 'laporan_k3':
            const pelapor = profilesMap[row.user_id || row.pelapor_id];
            return {
              'Pelapor': pelapor?.nama_lengkap || '-',
              'Tipe Pelapor': pelapor?.tipe_user || '-',
              'Jenis / Kategori Insiden': row.jenis_insiden || row.kategori_insiden || '-',
              'Lokasi Kejadian': row.lokasi_kejadian || '-',
              'Waktu Kejadian (WIB)': formatKeWIB(row.waktu_kejadian),
              'Deskripsi Kronologi': row.deskripsi || row.deskripsi_kejadian || '-',
              'Tindakan Pertama': row.tindakan_sementara || '-',
              'Status Penanganan': row.status_penanganan || 'Dilaporkan',
              'Waktu Pelaporan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_bebas_lab': // <- Mapper khusus pengajuan_bebas_lab
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Instansi': row.pemohon?.instansi || '-',
              'Peneliti Pendamping (Host)': row.host?.nama_lengkap || '-',
              'Tanggal Selesai Riset': row.tanggal_selesai || '-',
              'Cek Kebersihan Area': row.cek_kebersihan ? 'Sudah' : 'Belum',
              'Cek Alat & Bahan': row.cek_alat_bahan ? 'Sudah' : 'Belum',
              'Cek Data & Laporan': row.cek_data_laporan ? 'Sudah' : 'Belum',
              'Persetujuan Host': row.persetujuan_host || '-',
              'Persetujuan Admin': row.persetujuan_admin || '-',
              'Status Pengajuan': row.status_pengajuan || '-',
              'Catatan Admin': row.catatan_admin || '-',
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_lembur':
            return {
              'No. Surat': row.nomor_surat || '-',
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Judul Penelitian': row.judul_penelitian || '-',
              'Tanggal Lembur': row.tanggal_lembur,
              'Jam Lembur': `${row.waktu_mulai?.slice(0, 5) || '-'} - ${row.waktu_selesai?.slice(0, 5) || '-'} WIB`,
              'Alasan / Keperluan': row.tujuan_lembur || row.alasan_lembur || '-',
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_perpanjangan':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Tgl Selesai Saat Ini': row.tanggal_berakhir_lama || row.tanggal_selesai_lama || '-',
              'Permintaan Tgl Baru': row.tanggal_berakhir_baru || row.tanggal_selesai_baru || '-',
              'Alasan Perpanjangan': row.alasan_perpanjangan || '-',
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_inventaris':
            const pem = profilesMap[row.user_id];
            return {
              'Nama Pemohon': pem?.nama_lengkap || row.pemohon?.nama_lengkap || '-',
              'Nama Barang': row.katalog_inventaris?.nama_barang || '-',
              'Jumlah Diminta': `${row.jumlah_diminta || 0}`,
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'katalog_alat':
            return {
              'Kode / ID Alat': row.id,
              'Nama Alat': row.nama_alat,
              'Merk / Tipe': row.merk_tipe || '-',
              'Lokasi Ruangan': row.lokasi,
              'Kondisi Saat Ini': row.kondisi,
              'Status Operasional': row.status_operasional,
              'PIC / Teknisi': row.pic_alat || '-'
            };

          case 'katalog_inventaris':
            return {
              'Kode Barang': row.kode_barang || '-',
              'Nama Bahan / Barang': row.nama_barang,
              'Kategori': row.kategori,
              'Spesifikasi': row.spesifikasi || '-',
              'Lokasi Penyimpanan': row.lokasi_penyimpanan,
              'Stok Tersedia': `${row.stok_saat_ini} ${row.satuan}`
            };

          default:
            return row;
        }
      });

      const csvData = convertToCSV(cleanData);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }).replace(/[\/\s:,]/g, '-');
      link.setAttribute('download', `Laporan_${tableName}_${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (err: any) {
      console.error(err);
      alert(`Gagal mengunduh data ${label}: ${err.message}`);
    } finally {
      setLoadingTable(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 flex items-center gap-2 transition-colors">
        <span className="w-1.5 h-6 bg-blue-600 dark:bg-blue-500 rounded-full"></span> Ekspor Laporan Database
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 transition-colors">Unduh rekapitulasi data sistem yang sudah dirapikan, bebas ID teknis, dan disesuaikan ke format waktu lokal (WIB).</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {TABLES.map((t) => (
          <button
            key={t.table}
            onClick={() => handleExport(t.table, t.label)}
            disabled={loadingTable === t.table}
            className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/40 hover:bg-blue-50 dark:hover:bg-blue-950/30 border border-slate-200 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-900/50 rounded-xl text-left transition-all duration-300 group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3">
              <Database className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" />
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">{t.label}</span>
            </div>
            {loadingTable === t.table ? (
              <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}