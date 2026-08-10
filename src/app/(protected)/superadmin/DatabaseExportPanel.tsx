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
  { table: 'pengajuan_selesai_riset', label: 'Surat Bebas Lab (Selesai Riset)' },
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
      let query = '*';
      
      // =========================================================================
      // KUSTOMISASI KUERI UNTUK MENGAMBIL DATA RELASI YANG DIPERLUKAN
      // =========================================================================
      switch(tableName) {
        case 'profiles':
          query = '*, host:profiles!host_id(nama_lengkap)';
          break;
        case 'jadwal_reservasi':
          query = '*, pemohon:profiles!user_id(nama_lengkap, tipe_user, instansi), host:profiles!host_id(nama_lengkap), katalog_alat(nama_alat, lokasi)';
          break;
        case 'logbook_penggunaan':
          query = '*, jadwal_reservasi(waktu_mulai, waktu_selesai, pemohon:profiles!user_id(nama_lengkap, instansi), katalog_alat(nama_alat, lokasi))';
          break;
        case 'laporan_k3':
        case 'pengajuan_selesai_riset':
        case 'pengajuan_lembur':
        case 'pengajuan_perpanjangan':
          query = '*, pemohon:profiles!user_id(nama_lengkap, tipe_user, instansi)';
          break;
        case 'pengajuan_inventaris':
          query = '*, pemohon:profiles!user_id(nama_lengkap), katalog_inventaris(nama_barang)';
          break;
      }

      const { data, error } = await supabase.from(tableName).select(query);
      
      if (error) throw error;
      if (!data || data.length === 0) {
        alert(`Tabel ${label} masih kosong.`);
        setLoadingTable(null);
        return;
      }

      // =========================================================================
      // RESTRUKTURISASI DATA MATANG & RAPI (Hanya Pilih Kolom yang Penting)
      // =========================================================================
      const cleanData = data.map(row => {
        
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
              'Waktu Selesai Aktual (WIB)': formatKeWIB(row.waktu_selesai_aktual),
              'Penilaian Kondisi Alat': row.rating_alat || '-',
              'Penilaian Layanan': row.rating_layanan || '-',
              'Saran & Masukan': row.ulasan_teks || '-'
            };

          case 'logbook_penggunaan':
            const resv = row.jadwal_reservasi;
            return {
              'Nama Pemohon': resv?.pemohon?.nama_lengkap || '-',
              'Instansi Pemohon': resv?.pemohon?.instansi || '-',
              'Nama Alat': resv?.katalog_alat?.nama_alat || '-',
              'Lokasi Alat': resv?.katalog_alat?.lokasi || '-',
              'Jadwal Pemakaian': `${formatKeWIB(resv?.waktu_mulai_rencana)} s/d ${formatKeWIB(resv?.waktu_selesai)}`,
              'Kondisi Alat Awal': row.kondisi_awal,
              'Kondisi Alat Akhir': row.kondisi_akhir,
              'Catatan / Kendala': row.catatan_kendala || '-',
              // Mengubah format JSON parameter alat menjadi string list yang mudah dibaca (misal: "Suhu: 30C | Tekanan: 1atm")
              'Parameter Spesifik Alat': row.parameter_alat ? Object.entries(row.parameter_alat).map(([k, v]) => `${k}: ${v}`).join(' | ') : '-',
              'Waktu Pengisian Logbook (WIB)': formatKeWIB(row.created_at)
            };

          case 'laporan_k3':
            return {
              'Pelapor': row.pemohon?.nama_lengkap || '-',
              'Tipe Pelapor': row.pemohon?.tipe_user || '-',
              'Kategori Insiden': row.kategori_insiden,
              'Lokasi Kejadian': row.lokasi_kejadian,
              'Waktu Kejadian (WIB)': formatKeWIB(row.waktu_kejadian),
              'Deskripsi': row.deskripsi_kejadian,
              'Status Penanganan': row.status_penanganan,
              'Tindakan Admin': row.tindakan_diambil || '-',
              'Waktu Pelaporan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_lembur':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Tanggal Lembur': row.tanggal_lembur,
              'Jam Lembur': `${row.jam_mulai} - ${row.jam_selesai}`,
              'Alasan / Keperluan': row.alasan_lembur,
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_perpanjangan':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Tipe Pemohon': row.pemohon?.tipe_user || '-',
              'Tgl Awal Riset': row.tanggal_awal_riset,
              'Tgl Selesai Saat Ini': row.tanggal_selesai_lama,
              'Permintaan Tgl Baru': row.tanggal_selesai_baru,
              'Alasan Perpanjangan': row.alasan_perpanjangan,
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_selesai_riset':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Instansi': row.pemohon?.instansi || '-',
              'Status Loker': row.kunci_loker_kembali ? 'Selesai' : 'Belum Selesai',
              'Status Bahan Kimia': row.bahan_kimia_kembali ? 'Selesai' : 'Belum Selesai',
              'Status Alat Kaca': row.alat_kaca_kembali ? 'Selesai' : 'Belum Selesai',
              'Catatan / Tanggungan': row.catatan || '-',
              'Status Pengajuan': row.status_pengajuan,
              'Waktu Pengajuan (WIB)': formatKeWIB(row.created_at)
            };

          case 'pengajuan_inventaris':
            return {
              'Nama Pemohon': row.pemohon?.nama_lengkap || '-',
              'Nama Barang': row.katalog_inventaris?.nama_barang || '-',
              'Jumlah Diminta': `${row.jumlah_diminta} ${row.satuan}`,
              'Keperluan': row.keperluan || '-',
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