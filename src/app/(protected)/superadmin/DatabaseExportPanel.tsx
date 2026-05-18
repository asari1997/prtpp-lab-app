// src/app/(protected)/superadmin/DatabaseExportPanel.tsx
'use client';

import { useState } from 'react';
import { createClient } from '../../../lib/supabase/client';
import { Download, Database, Loader2 } from 'lucide-react';

const TABLES = [
  { table: 'profiles', label: 'Data Pengguna (Profiles)' },
  { table: 'jadwal_reservasi', label: 'Jadwal Reservasi' },
  { table: 'katalog_alat', label: 'Katalog Alat' },
  { table: 'katalog_inventaris', label: 'Katalog Inventaris' },
  { table: 'laporan_k3', label: 'Laporan Insiden K3' },
  { table: 'logbook_penggunaan', label: 'Logbook Penggunaan Alat' },
  { table: 'pengajuan_selesai_riset', label: 'Surat Bebas Lab (Selesai Riset)' },
  { table: 'pengajuan_inventaris', label: 'Permintaan Bahan/Inventaris' },
  { table: 'pengajuan_lembur', label: 'Pengajuan Lembur' },
  { table: 'pengajuan_perpanjangan', label: 'Perpanjangan Riset' },
];

export default function DatabaseExportPanel() {
  const [loadingTable, setLoadingTable] = useState<string | null>(null);
  const [supabase] = useState(() => createClient());

  const convertToCSV = (objArray: any[]) => {
    if (objArray.length === 0) return '';
    const headers = Object.keys(objArray[0]);
    const csvRows = [];
    
    // Header baris
    csvRows.push(headers.join(','));

    // Data baris
    for (const row of objArray) {
      const values = headers.map(header => {
        const val = row[header];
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
      const { data, error } = await supabase.from(tableName).select('*');
      
      if (error) throw error;
      if (!data || data.length === 0) {
        alert(`Tabel ${label} masih kosong. Tidak ada data untuk diunduh.`);
        setLoadingTable(null);
        return;
      }

      const csvData = convertToCSV(data);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `Backup_${tableName}_${dateStr}.csv`);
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
        <span className="w-1.5 h-6 bg-blue-600 dark:bg-blue-500 rounded-full"></span> Ekspor / Backup Database
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 transition-colors">Unduh salinan mentah dari tabel database sistem ke dalam format CSV.</p>
      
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