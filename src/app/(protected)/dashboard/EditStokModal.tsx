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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
        <h3 className="font-black text-slate-800 text-lg mb-1">Update Stok</h3>
        <p className="text-xs text-slate-500 mb-6">{item.nama_barang}</p>
        
        {/* PERBAIKAN: Penambahan shrink-0 dan penyesuaian ukuran font */}
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => setStok(Math.max(0, stok - 1))} 
            className="w-12 h-12 shrink-0 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-2xl font-black transition-colors"
          >
            -
          </button>
          
          <input 
            type="number" 
            value={stok} 
            onChange={(e) => setStok(parseInt(e.target.value) || 0)}
            className="flex-1 w-full text-center text-3xl font-black text-slate-800 bg-transparent focus:outline-none"
          />
          
          <button 
            onClick={() => setStok(stok + 1)} 
            className="w-12 h-12 shrink-0 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center text-2xl font-black shadow-md shadow-blue-200 transition-all"
          >
            +
          </button>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition">Batal</button>
          <button 
            onClick={handleUpdate}
            disabled={loading}
            className="flex-[2] py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-blue-200 transition-all disabled:opacity-50"
          >
            {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>
    </div>
  );
}