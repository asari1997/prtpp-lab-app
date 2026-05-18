// src/app/(protected)/dashboard/EditStokModal.tsx
'use client';

import { useState } from 'react';
import { updateStokAction } from '../../../lib/actions/inventaris';

export default function EditStokModal({ item, onClose }: any) {
  const [stok, setStok] = useState(item.stok);
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    setLoading(true);
    const res = await updateStokAction(item.id, stok);
    if (res.success) onClose();
    else alert(res.message);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 transition-all duration-300">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200 transition-colors duration-300">
        <h3 className="font-black text-slate-800 dark:text-slate-100 text-lg mb-1 transition-colors">Update Stok</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 transition-colors">{item.nama_barang}</p>
        
        {/* INTERAKSI COUNTER STOK */}
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => setStok(Math.max(0, stok - 1))} 
            className="w-12 h-12 shrink-0 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-2xl font-black transition-colors duration-300"
          >
            -
          </button>
          
          <input 
            type="number" 
            value={stok} 
            onChange={(e) => setStok(parseInt(e.target.value) || 0)}
            className="flex-1 w-full text-center text-3xl font-black text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none transition-colors duration-300"
          />
          
          <button 
            onClick={() => setStok(stok + 1)} 
            className="w-12 h-12 shrink-0 rounded-2xl bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white flex items-center justify-center text-2xl font-black shadow-md shadow-blue-200 dark:shadow-none transition-all duration-300"
          >
            +
          </button>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={onClose} 
            className="flex-1 py-3 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl border border-transparent dark:border-slate-700 transition-all duration-300"
          >
            Batal
          </button>
          <button 
            onClick={handleUpdate}
            disabled={loading}
            className="flex-[2] py-3 bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white rounded-2xl text-sm font-black shadow-lg shadow-blue-200 dark:shadow-none transition-all duration-300 disabled:opacity-50"
          >
            {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>
    </div>
  );
}