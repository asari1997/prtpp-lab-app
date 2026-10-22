// src/app/(protected)/dashboard/TambahStokProyekMenu.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { bulkInsertStokProyek } from '../../../lib/actions/inventaris';

// Daftar Kategori Resmi yang Diizinkan
const KATEGORI_IZIN = ['Bahan Kimia', 'Reagen', 'Gas', 'Consumables', 'Lainnya'];

export default function TambahStokProyekMenu() {
  const [isOpenMenu, setIsOpenMenu] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [isMounted, setIsMounted] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpenMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 1. UNDUH TEMPLATE CSV (SESUAI KATEGORI RESMI)
  const handleDownloadTemplate = () => {
    const header = ['nama_barang', 'kategori', 'stok', 'satuan', 'lokasi_simpan'];
    const contohData = [
      ['Etanol 96% Pro Analisis', 'Bahan Kimia', '2.5', 'L', 'Lemari Asam Lab 1'],
      ['Pencitraan Elisa Kit Batch A', 'Reagen', '100', 'Test', 'Freezer Lab 2 (-20C)'],
      ['Gas Argon High Purity', 'Gas', '1', 'Tabung', 'Area Tabung Gas Luar'],
      ['Pipette Tip 1000uL Blue', 'Consumables', '5', 'Pack', 'Rak Bahan Kering'],
      ['Ekstrak Daun Kelor Murni', 'Lainnya', '500', 'mL', 'Kulkas Bahan 4C']
    ];

    const csvContent = [
      header.join(','),
      ...contohData.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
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

  // 2. UNGGAH & BACA CSV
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

  // PARSER CSV ROBUST (MENDUKUNG KOMA & TITIK KOMA DARIPADA EXCEL)
  const parseCSV = (text: string) => {
    // Hapus karakter BOM tersembunyi (\uFEFF) dari Excel
    const cleanText = text.replace(/^\uFEFF/, '');
    const lines = cleanText.split(/\r?\n/).filter((line) => line.trim() !== '');

    if (lines.length < 2) {
      alert('Format berkas kosong atau tidak memiliki data.');
      return;
    }

    // Deteksi otomatis apakah file menggunakan koma (,) atau titik koma (;)
    const firstLine = lines[0];
    const delimiter = firstLine.includes(';') ? ';' : ',';

    const parsedRows: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cells: string[] = [];
      let currentCell = '';
      let insideQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];

        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === delimiter && !insideQuotes) {
          cells.push(currentCell.trim());
          currentCell = '';
        } else {
          currentCell += char;
        }
      }
      cells.push(currentCell.trim());

      // Sanitasi karakter kutip luar/dalam
      const cleaned = cells.map((cell) => {
        let val = cell.trim();
        if (val.startsWith('"') && val.endsWith('"')) {
          val = val.substring(1, val.length - 1);
        }
        return val.replace(/""/g, '"').trim();
      });

      if (cleaned.length >= 4 && cleaned[0]) {
        const rawKategori = cleaned[1] || 'Lainnya';

        // Validasi Kategori
        const matchedKategori =
          KATEGORI_IZIN.find(
            (k) => k.toLowerCase() === rawKategori.toLowerCase()
          ) || 'Lainnya';

        // Parsing Angka Stok (Mendukung desimal koma/titik dari Excel)
        const rawStok = cleaned[2] ? cleaned[2].replace(',', '.') : '0';

        parsedRows.push({
          nama_barang: cleaned[0],
          kategori: matchedKategori,
          stok: parseFloat(rawStok) || 0,
          satuan: cleaned[3] || 'Pcs',
          lokasi_simpan: cleaned[4] && cleaned[4] !== '' ? cleaned[4] : 'Lab Utama',
        });
      }
    }

    setCsvData(parsedRows);
  };

  // 4. SIMPAN DENGAN ACTION BULK
  const handleSaveBulk = async () => {
    if (csvData.length === 0) return;
    setIsLoading(true);

    try {
      // Pass 'Pribadi/Proyek' untuk inventaris periset
      const res = await bulkInsertStokProyek(csvData, 'Pribadi/Proyek');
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

      {/* MODAL IMPOR MASSAL */}
      {showModal && isMounted && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 dark:border-slate-800 p-6 md:p-8 space-y-5 text-left relative">
            
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Upload Bahan Proyek Massal</h3>
                <p className="text-xs text-slate-500 mt-1">Impor daftar bahan/reagen milik proyek riset Anda langsung ke dasbor.</p>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Banner Unduh Template CSV */}
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Format Template CSV Resmi</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  Kategori diizinkan: <strong>Bahan Kimia, Reagen, Gas, Consumables, Lainnya</strong>.
                </p>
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

            {/* Input Berkas CSV */}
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

            {/* Pratinjau Teks Bersih */}
            {csvData.length > 0 && (
              <div className="max-h-36 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl p-2 text-[11px] bg-slate-50 dark:bg-slate-950">
                <p className="font-bold text-slate-500 mb-1 px-2">Pratinjau Bahan Riset:</p>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800 px-2">
                  {csvData.slice(0, 5).map((d, idx) => (
                    <li key={idx} className="py-1.5 flex justify-between items-center">
                      <div className="truncate max-w-[220px]">
                        <span className="font-medium text-slate-700 dark:text-slate-200 block truncate">{d.nama_barang}</span>
                        <span className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold">{d.kategori}</span>
                      </div>
                      <span className="text-slate-500 text-right">{d.stok} {d.satuan} <br/><span className="text-[9px] text-blue-500">{d.lokasi_simpan}</span></span>
                    </li>
                  ))}
                  {csvData.length > 5 && (
                    <li className="pt-1 text-center text-slate-400 italic">...dan {csvData.length - 5} bahan lainnya</li>
                  )}
                </ul>
              </div>
            )}

            {/* Tombol Aksi */}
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
        </div>,
        document.body
      )}
    </div>
  );
}