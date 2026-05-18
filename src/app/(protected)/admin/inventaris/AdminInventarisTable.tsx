'use client';

import { useState } from 'react';
import EditStokModal from '../../dashboard/EditStokModal';

export default function AdminInventarisTable({ seluruhStok }: { seluruhStok: any[] }) {
  const [selectedItem, setSelectedItem] = useState<any>(null);

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 transition-colors">
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Nama Barang</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase text-center">Kategori</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Kepemilikan</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase text-right">Stok Riil</th>
                <th className="p-5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors">
              {seluruhStok?.map((item: any) => {
                const isFasilitasLab = item.kategori_kepemilikan === 'Fasilitas Lab';

                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors duration-300 group">
                    <td className="p-5">
                      <p className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">{item.nama_barang}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 transition-colors">{item.lokasi_simpan || 'Lokasi tidak diatur'}</p>
                    </td>
                    <td className="p-5 text-center">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 uppercase transition-colors">
                        {item.kategori}
                      </span>
                    </td>
                    <td className="p-5">
                      {isFasilitasLab ? (
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors">Fasilitas Lab</span>
                      ) : (
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-purple-600 dark:text-purple-400 transition-colors">Pribadi/Proyek</span>
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 transition-colors">{item.profiles?.nama_lengkap}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-5 text-right">
                      <span className={`text-sm font-black transition-colors ${item.stok <= 0 ? 'text-red-500 dark:text-red-400' : 'text-slate-700 dark:text-slate-200'}`}>
                        {item.stok}
                      </span>
                      <span className="text-[10px] ml-1 text-slate-400 dark:text-slate-500 transition-colors">{item.satuan}</span>
                    </td>
                    <td className="p-5 text-center">
                      <div className="flex justify-center gap-2">
                        {isFasilitasLab ? (
                          // TOMBOL EDIT AKTIF (Hanya untuk Fasilitas Lab)
                          <button 
                            onClick={() => setSelectedItem(item)}
                            className="p-2.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white dark:hover:text-white rounded-xl transition-all"
                            title="Update Stok Fasilitas Lab"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                        ) : (
                          // IKON GEMBOK (Untuk Pribadi/Proyek)
                          <div 
                            className="p-2.5 text-slate-300 dark:text-slate-600 cursor-not-allowed transition-colors" 
                            title="Bahan Pribadi hanya dapat diupdate oleh pemiliknya di dasbor mereka."
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Render Modal jika ada item dipilih */}
      {selectedItem && (
        <EditStokModal 
          item={selectedItem} 
          onClose={() => setSelectedItem(null)} 
        />
      )}
    </>
  );
}