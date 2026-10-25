// src/app/(protected)/admin/inventaris/TambahBarangMenu.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { bulkInsertStokProyek } from '../../../../lib/actions/inventaris';

const KATEGORI_IZIN = ['Bahan Kimia', 'Reagen', 'Gas', 'Consumables', 'Lainnya'];

export default function TambahBarangMenu() {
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

  // 1. TAMBAHKAN STOK_MINIMUM KE TEMPLATE CSV
  const handleDownloadTemplate = () => {
    const header = ['nama_barang', 'kategori', 'stok', 'satuan', 'lokasi_simpan', 'stok_minimum'];
    const contohData = [
      ['Etanol 96% Pro Analisis', 'Bahan Kimia', '2.5', 'L', 'Lemari Asam Lab 1', '0.5'],
      ['Pencitraan Elisa Kit Batch A', 'Reagen', '100', 'Test', 'Freezer Lab 2 (-20C)', '10'],
      ['Gas Argon High Purity', 'Gas', '1', 'Tabung', 'Area Tabung Gas Luar', '1'],
      ['Pipette Tip 1000uL Blue', 'Consumables', '5', 'Pack', 'Rak Bahan Kering', '2'],
      ['Ekstrak Daun Kelor Murni', 'Lainnya', '500', 'mL', 'Kulkas Bahan 4C', '50']
    ];

    const csvContent = [
      header.join(','),
      ...contohData.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_inventaris_lab_prtpp.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsOpenMenu(false);
  };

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

  // 2. PARSE DAN AMBIL KOLOM STOK_MINIMUM
  const parseCSV = (text: string) => {
    // 1. Bersihkan BOM (Byte Order Mark)
    const cleanText = text.replace(/^\uFEFF/, '');
    const rawLines = cleanText.split(/\r?\n/).filter((line) => line.trim() !== '');

    if (rawLines.length < 2) {
      alert('Format berkas kosong atau tidak memiliki data.');
      return;
    }

    // 2. NORMALISASI BARIS (Menghilangkan bungkus tanda petik ganda ganda dari Excel/Editor)
    const lines = rawLines.map((line) => {
      let l = line.trim();
      if (l.startsWith('"') && l.endsWith('"') && l.includes('""')) {
        l = l.substring(1, l.length - 1).replace(/""/g, '"');
      }
      return l;
    });

    const parsedRows: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;

      // Deteksi delimiter (koma, titik-koma, atau tab)
      let delimiter = ',';
      if ((line.match(/;/g) || []).length > (line.match(/,/g) || []).length) {
        delimiter = ';';
      } else if (line.includes('\t')) {
        delimiter = '\t';
      }

      // Split sel berdasarkan delimiter dengan memperhatikan tanda petik
      const rawCells: string[] = [];
      let currentCell = '';
      let insideQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === delimiter && !insideQuotes) {
          rawCells.push(currentCell);
          currentCell = '';
        } else {
          currentCell += char;
        }
      }
      rawCells.push(currentCell);

      // Bersihkan tanda petik dan spasi pada tiap sel
      const cleaned = rawCells.map((cell) => {
        let val = cell.trim();
        if (val.startsWith('"') && val.endsWith('"')) {
          val = val.substring(1, val.length - 1);
        }
        return val.replace(/""/g, '"').trim();
      });

      if (cleaned.length >= 4 && cleaned[0]) {
        const rawNama = cleaned[0];
        const rawKategori = cleaned[1] || 'Lainnya';
        const matchedKategori =
          KATEGORI_IZIN.find(
            (k) => k.toLowerCase() === rawKategori.toLowerCase()
          ) || 'Lainnya';

        const rawStok = cleaned[2] ? cleaned[2].replace(',', '.') : '0';
        const rawStokMin = cleaned[5] ? cleaned[5].replace(',', '.') : '5';

        parsedRows.push({
          nama_barang: rawNama,
          kategori: matchedKategori,
          stok: parseFloat(rawStok) || 0,
          satuan: cleaned[3] || 'Pcs',
          lokasi_simpan: cleaned[4] && cleaned[4] !== '' ? cleaned[4] : 'Lab Utama',
          stok_minimum: parseFloat(rawStokMin) || 5,
        });
      }
    }

    if (parsedRows.length === 0) {
      alert('Data tidak terbaca. Pastikan format CSV sesuai template.');
    } else {
      setCsvData(parsedRows);
    }
  };

  const handleSaveBulk = async () => {
    if (csvData.length === 0) return;
    setIsLoading(true);

    try {
      // Pass 'Fasilitas Lab' secara eksplisit
      const res = await bulkInsertStokProyek(csvData, 'Fasilitas Lab');
      if (res.success) {
        alert(`Berhasil menambahkan ${csvData.length} item inventaris fasilitas lab!`);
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
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpenMenu(!isOpenMenu)}
        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
      >
        <span>+ Tambah Inventaris</span>
        <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpenMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpenMenu && (
        <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 py-2 z-50 animate-in fade-in duration-150">
          <Link
            href="/admin/inventaris/tambah"
            onClick={() => setIsOpenMenu(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span>📝</span> Input Satuan (Form)
          </Link>
          <button
            type="button"
            onClick={() => {
              setIsOpenMenu(false);
              setShowModal(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left border-t border-slate-50 dark:border-slate-800 cursor-pointer"
          >
            <span>📊</span> Impor Massal (.CSV)
          </button>
        </div>
      )}

      {showModal && isMounted && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-xl p-6 md:p-8 space-y-5 text-left border border-slate-100 dark:border-slate-800 relative">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Upload Inventaris Massal</h3>
                <p className="text-xs text-slate-500 mt-1">Impor data stok reagen & bahan kimia laboratorium.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold cursor-pointer">✕</button>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-emerald-900 dark:text-emerald-200">Format Template CSV Resmi</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Kategori: <strong>Bahan Kimia, Reagen, Gas, Consumables, Lainnya</strong></p>
              </div>
              <button type="button" onClick={handleDownloadTemplate} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition flex items-center gap-1.5 cursor-pointer">
                Unduh Template
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center space-y-2">
              <input type="file" accept=".csv" onChange={handleFileUpload} className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 cursor-pointer" />
              {fileName && <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ {fileName} — ({csvData.length} baris terdeteksi)</p>}
            </div>

            {/* PRATINJAU DATA DENGAN INFORMASI STOK MINIMUM */}
            {csvData.length > 0 && (
              <div className="max-h-36 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl p-2 text-[11px] bg-slate-50 dark:bg-slate-950">
                <p className="font-bold text-slate-500 mb-1 px-2">Pratinjau Data:</p>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800 px-2">
                  {csvData.slice(0, 5).map((d, idx) => (
                    <li key={idx} className="py-1.5 flex justify-between items-center">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{d.nama_barang}</span>
                      <span className="text-slate-500">
                        Stok: <strong>{d.stok}</strong> {d.satuan} (Min: {d.stok_minimum})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">Batal</button>
              <button type="button" disabled={isLoading || csvData.length === 0} onClick={handleSaveBulk} className="flex-[2] py-3 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md disabled:opacity-50 cursor-pointer">
                {isLoading ? 'Menyimpan...' : `Simpan ${csvData.length} Barang`}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}