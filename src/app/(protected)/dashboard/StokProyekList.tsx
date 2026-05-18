// src/app/(protected)/dashboard/StokProyekList.tsx
'use client';

import { useState } from 'react';
import EditStokModal from './EditStokModal';

export default function StokProyekList({ myStock }: { myStock: any[] }) {
  const [selectedItem, setSelectedItem] = useState<any>(null);

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
        <div className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors duration-300">
          {myStock && myStock.length > 0 ? myStock.map((inv: any) => (
            <div key={inv.id} className="p-4 sm:p-5 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-300 group">
              <div className="pr-2">
                <h4 className="font-bold text-slate-700 dark:text-slate-200 text-sm transition-colors">{inv.nama_barang}</h4>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mt-0.5 transition-colors">{inv.kategori}</p>
              </div>
              
              <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                <div className="text-right">
                  <span className={`text-lg font-black transition-colors ${inv.stok <= 5 ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {inv.stok}
                  </span>
                  <span className="text-[10px] ml-1 text-slate-500 dark:text-slate-400 font-bold uppercase transition-colors">{inv.satuan}</span>
                </div>
                
                {/* PERBAIKAN: opacity-100 di HP, opacity-0 hanya di Desktop (md:) sebelum di-hover */}
                <button 
                  onClick={() => setSelectedItem(inv)}
                  className="p-2.5 sm:p-2 bg-slate-100 dark:bg-slate-800 sm:bg-transparent dark:sm:bg-transparent sm:text-slate-400 dark:sm:text-slate-500 text-blue-600 dark:text-blue-400 hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white dark:hover:text-white rounded-xl transition-all opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                  title="Update Stok"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            </div>
          )) : (
            <p className="p-8 text-center text-sm text-slate-400 dark:text-slate-500 transition-colors">Belum ada bahan proyek yang dicatat.</p>
          )}
        </div>
      </div>

      {selectedItem && (
        <EditStokModal 
          item={selectedItem} 
          onClose={() => setSelectedItem(null)} 
        />
      )}
    </>
  );
}