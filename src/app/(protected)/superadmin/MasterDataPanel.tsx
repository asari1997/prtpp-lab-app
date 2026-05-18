// src/app/(protected)/superadmin/MasterDataPanel.tsx
'use client';

import { useState } from 'react';
import { addMasterDataAction, deleteMasterDataAction } from '../../../lib/actions/admin';

export default function MasterDataPanel({ initialData }: { initialData: any[] }) {
  const [activeCategory, setActiveCategory] = useState('KELOMPOK_RISET');
  const [newValue, setNewValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // ========================================================
  // PERBAIKAN: Menambahkan Kategori Pengenal Kepala Lab
  // ========================================================
  const categories = [
    { id: 'KELOMPOK_RISET', label: 'Kelompok Riset (BRIN)' },
    { id: 'SATUAN_BAHAN', label: 'Satuan Inventaris (ml, gr)' },
    { id: 'KATEGORI_ALAT', label: 'Kategori Instrumen' },
    { id: 'JENJANG_EKSTERNAL', label: 'Jenjang Peneliti (Eksternal)' },
    { id: 'LOKASI_LAB', label: 'Lokasi Laboratorium' },
    { id: 'INSTANSI', label: 'Instansi / Universitas (Eksternal)' },
    { id: 'NAMA_KEPALA_LAB', label: 'Nama Kepala Laboratorium' }, // <-- BARIS BARU
    { id: 'NIP_KEPALA_LAB', label: 'NIP Kepala Laboratorium' }     // <-- BARIS BARU
  ];
  // ========================================================

  const currentData = initialData.filter(d => d.kategori === activeCategory);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim() || isProcessing) return;

    setIsProcessing(true);
    
    try {
      const result = await addMasterDataAction(activeCategory, newValue);

      if (!result.success) {
        alert(result.message);
      } else {
        setNewValue('');
      }
    } catch (err) {
      alert('Terjadi kesalahan jaringan saat menghubungi server.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const handleDelete = async (id: string, nilai: string) => {
    if (!confirm(`Hapus "${nilai}" dari referensi sistem?`)) return;
    
    setIsProcessing(true);
    try {
      const result = await deleteMasterDataAction(id);
      if (!result.success) {
        alert(result.message);
      }
    } catch (err) {
      alert('Terjadi kesalahan saat menghapus data.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full transition-colors duration-300">
      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2 transition-colors">
        <span className="w-1.5 h-6 bg-teal-500 dark:bg-teal-600 rounded-full"></span>
        Referensi Master Data
      </h2>
      
      <div className="mb-5">
        <select 
          value={activeCategory} 
          onChange={(e) => setActiveCategory(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-teal-500 outline-none cursor-pointer transition-colors duration-300"
        >
          {categories.map(cat => (
            <option key={cat.id} value={cat.id} className="dark:bg-slate-900 dark:text-slate-300">{cat.label}</option>
          ))}
        </select>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input 
          type="text" 
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder="Ketik nilai baru..." 
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500 dark:focus:ring-teal-600 outline-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
        />
        <button 
          type="submit" 
          disabled={isProcessing || !newValue.trim()}
          className="bg-teal-600 dark:bg-teal-600 hover:bg-teal-700 dark:hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 disabled:opacity-50"
        >
          {isProcessing ? 'Proses...' : 'Tambah'}
        </button>
      </form>

      <div className="flex-1 overflow-y-auto pr-2 max-h-60 space-y-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        {currentData.length > 0 ? currentData.map(item => (
          <div key={item.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-slate-200 dark:hover:border-slate-700 transition-colors duration-300">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">{item.nilai}</span>
            <button 
              onClick={() => handleDelete(item.id, item.nilai)}
              disabled={isProcessing}
              className="text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 disabled:opacity-50"
              title="Hapus Referensi"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        )) : (
          <p className="text-center text-xs text-slate-400 dark:text-slate-500 italic py-4 transition-colors">Belum ada data referensi untuk kategori ini.</p>
        )}
      </div>
    </div>
  );
}