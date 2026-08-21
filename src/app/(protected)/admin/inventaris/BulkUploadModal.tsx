// src/app/(protected)/admin/inventaris/BulkUploadModal.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { bulkInsertInventaris } from '../../../../lib/actions/admin'; // nanti kita buat action-nya

export default function BulkUploadModal({ onClose }: { onClose: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const router = useRouter();

  // Membaca file CSV/Excel yang diexport ke CSV
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(l => l.trim() !== '');
    if (lines.length < 2) {
      alert('Format file kosong atau tidak valid.');
      return;
    }

    // Ambil header (baris pertama)
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]+/g, ''));
    
    const result = [];
    for (let i = 1; i < lines.length; i++) {
      // Penanganan sederhana pemisah koma CSV
      const currentLine = lines[i].split(',').map(val => val.trim().replace(/['"]+/g, ''));
      if (currentLine.length >= headers.length) {
        result.push({
          nama_barang: currentLine[0] || '',
          kategori: currentLine[1] || 'Umum',
          stok: parseInt(currentLine[2]) || 0,
          satuan: currentLine[3] || 'Pcs',
          lokasi_simpan: currentLine[4] || 'Lab Utama',
          kategori_kepemilikan: 'Fasilitas Lab'
        });
      }
    }
    setCsvData(result);
  };

  const handleSubmitting = async () => {
    if (csvData.length === 0) return;
    setIsLoading(true);

    const res = await bulkInsertInventaris(csvData);
    if (res.success) {
      alert(`Berhasil mengimpor ${csvData.length} data barang!`);
      router.refresh();
      onClose();
    } else {
      alert('Gagal mengimpor: ' + res.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 dark:border-slate-800 p-6 space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Upload Inventaris Massal (CSV)</h3>
          <p className="text-xs text-slate-500 mt-1">
            Format Kolom CSV urut: <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-blue-500">nama_barang, kategori, stok, satuan, lokasi_simpan</code>
          </p>
        </div>

        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center">
          <input 
            type="file" 
            accept=".csv" 
            onChange={handleFileUpload} 
            className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
          />
          {fileName && <p className="text-xs font-bold text-emerald-600 mt-2">File dipilih: {fileName} ({csvData.length} baris terbaca)</p>}
        </div>

        <div className="flex gap-3 pt-2">
          <button 
            type="button" 
            onClick={onClose} 
            className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
          >
            Batal
          </button>
          <button 
            type="button" 
            disabled={isLoading || csvData.length === 0}
            onClick={handleSubmitting}
            className="flex-[2] py-3 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md disabled:opacity-50"
          >
            {isLoading ? 'Menyimpan...' : `Simpan ${csvData.length} Barang`}
          </button>
        </div>
      </div>
    </div>
  );
}