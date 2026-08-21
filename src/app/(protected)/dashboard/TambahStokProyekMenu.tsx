// src/app/(protected)/dashboard/TambahStokProyekMenu.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { bulkInsertStokProyek } from '../../../lib/actions/inventaris'; // sesuaikan path import action Anda

export default function TambahStokProyekMenu() {
  const [isOpenMenu, setIsOpenMenu] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpenMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 1. Unduh Template CSV
  const handleDownloadTemplate = () => {
    const header = ['nama_barang', 'kategori', 'stok', 'satuan', 'lokasi_simpan'];
    const contohData = [
      ['Ekstrak Daun Kelor', 'Sampel Riset', '500', 'mL', 'Freezer Lab 2'],
      ['Susu Kambing Bubuk Batch 1', 'Bahan Baku', '2', 'kg', 'Kulkas Bahan 4C'],
      ['Maltodextrin DE 10', 'Bahan Penolong', '1', 'kg', 'Rak Bahan Kering']
    ];

    const csvContent = [
      header.join(','),
      ...contohData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_stok_proyek_prtpp.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsOpenMenu(false);
  };

  // 2. Parse CSV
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
    const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length < 2) {
      alert('Format berkas kosong atau tidak memiliki data.');
      return;
    }

    const parsedRows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const matches = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
      const cleaned = matches.map(m => m.replace(/^"|"$/g, '').trim());

      if (cleaned.length >= 4 && cleaned[0]) {
        parsedRows.push({
          nama_barang: cleaned[0],
          kategori: cleaned[1] || 'Umum',
          stok: parseInt(cleaned[2], 10) || 0,
          satuan: cleaned[3] || 'Pcs',
          lokasi_simpan: cleaned[4] || 'Lab Utama'
        });
      }
    }

    setCsvData(parsedRows);
  };

  // 3. Simpan Bulk
  const handleSaveBulk = async () => {
    if (csvData.length === 0) return;
    setIsLoading(true);

    try {
      const res = await bulkInsertStokProyek(csvData);
      if (res.success) {
        alert(`Berhasil menambahkan ${csvData.length} bahan proyek ke dasbor Anda!`);
        setShowModal(false);
        setCsvData([]);
        setFileName('');
        router.refresh();
      } else {
        alert('Gagal mengimpor: ' + res.message);
      }
    } catch {
      alert('Terjadi kesalahan saat mengunggah.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex-1 md:flex-none" ref={menuRef}>
      {/* Tombol Pemicu Dropdown */}
      <button
        type="button"
        onClick={() => setIsOpenMenu(!isOpenMenu)}
        className="w-full text-center bg-emerald-500 dark:bg-emerald-600 text-emerald-950 dark:text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-emerald-400 dark:hover:bg-emerald-500 transition-colors shadow-lg border border-emerald-400/50 flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <span>+</span> Stok Bahan
        <svg className={`w-4 h-4 transition-transform duration-200 ${isOpenMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Menu Dropdown */}
      {isOpenMenu && (
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
          <Link
            href="/dashboard/inventaris/tambah"
            onClick={() => setIsOpenMenu(false)}
            className="flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-lg">📝</span>
            <div>
              <p className="leading-none text-sm">Input Satuan</p>
              <span className="text-[10px] text-slate-400 font-normal">Form input satu per satu</span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsOpenMenu(false);
              setShowModal(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer border-t border-slate-50 dark:border-slate-800"
          >
            <span className="p-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-lg">📊</span>
            <div>
              <p className="leading-none text-sm">Upload Excel / CSV</p>
              <span className="text-[10px] text-slate-400 font-normal">Upload banyak bahan riset</span>
            </div>
          </button>
        </div>
      )}

      {/* MODAL UPLOAD BULK STOK PROYEK */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 dark:border-slate-800 p-6 md:p-8 space-y-6 text-left">
            
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Upload Bahan Proyek Massal</h3>
                <p className="text-xs text-slate-500 mt-1">Impor daftar bahan/reagen milik proyek riset Anda langsung ke dasbor.</p>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            {/* Banner Unduh Template */}
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Format Template CSV</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Unduh template lalu edit menggunakan Microsoft Excel.</p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                Unduh Template
              </button>
            </div>

            {/* Input Berkas */}
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center space-y-2">
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileUpload} 
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
              />
              {fileName && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  ✓ {fileName} — ({csvData.length} baris bahan terdeteksi)
                </p>
              )}
            </div>

            {/* Preview Singkat */}
            {csvData.length > 0 && (
              <div className="max-h-36 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl p-2 text-[11px] bg-slate-50 dark:bg-slate-950">
                <p className="font-bold text-slate-500 mb-1 px-2">Pratinjau Bahan Riset:</p>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800 px-2">
                  {csvData.slice(0, 5).map((d, idx) => (
                    <li key={idx} className="py-1 flex justify-between">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{d.nama_barang}</span>
                      <span className="text-slate-500">{d.stok} {d.satuan} • {d.lokasi_simpan}</span>
                    </li>
                  ))}
                  {csvData.length > 5 && (
                    <li className="pt-1 text-center text-slate-400 italic">...dan {csvData.length - 5} bahan lainnya</li>
                  )}
                </ul>
              </div>
            )}

            {/* Aksi */}
            <div className="flex gap-3 pt-2">
              <button 
                type="button" 
                onClick={() => setShowModal(false)} 
                className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={isLoading || csvData.length === 0}
                onClick={handleSaveBulk}
                className="flex-[2] py-3 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md disabled:opacity-50 transition cursor-pointer"
              >
                {isLoading ? 'Menyimpan...' : `Simpan ${csvData.length} Bahan`}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}