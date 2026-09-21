'use client';

import { useState, useMemo } from 'react';
import { KatalogInventaris } from '../../types/database.types';
import Link from 'next/link';

export default function InventarisList({ initialData, searchQuery }: { initialData: KatalogInventaris[], searchQuery: string }) {
  const [activeKategori, setActiveKategori] = useState('Semua');
  const [activeKepemilikan, setActiveKepemilikan] = useState('Semua');

  // Kategori khusus bahan habis pakai
  const categories = ['Semua', 'Bahan Kimia', 'Reagen', 'Gas', 'Consumables', 'Lainnya'];
  const ownerships = ['Semua', 'Fasilitas Lab', 'Pribadi/Proyek'];

  const filteredData = useMemo(() => {
    const kategoriBanned = ['alat gelas', 'glassware', 'peralatan', 'micropipette', 'mikropipet', 'instrumen'];

    return initialData.filter(item => {
      // Safety check: Blokir alat permanen jika ada yang lolos
      const itemKategoriLower = (item.kategori || '').toLowerCase();
      const isBannedCategory = kategoriBanned.some(banned => itemKategoriLower.includes(banned));
      if (isBannedCategory) return false;

      // Filter Pencarian Teks
      const matchSearch = !searchQuery || item.nama_barang?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Filter Kategori & Kepemilikan
      const matchKategori = activeKategori === 'Semua' || item.kategori === activeKategori;
      const matchKepemilikan = activeKepemilikan === 'Semua' || item.kategori_kepemilikan === activeKepemilikan;
      
      return matchSearch && matchKategori && matchKepemilikan;
    });
  }, [initialData, activeKategori, activeKepemilikan, searchQuery]);

  return (
    <section className="max-w-7xl mx-auto px-4">
      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
        <div className="flex-1">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 block transition-colors">
            Kategori Bahan
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map(kat => (
              <button 
                key={kat} 
                onClick={() => setActiveKategori(kat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  activeKategori === kat 
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-md' 
                    : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {kat}
              </button>
            ))}
          </div>
        </div>
        <div className="w-px bg-slate-200 dark:bg-slate-800 hidden md:block transition-colors duration-300"></div>
        <div className="flex-1">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 block transition-colors">
            Kepemilikan
          </label>
          <div className="flex flex-wrap gap-2">
            {ownerships.map(own => (
              <button 
                key={own} 
                onClick={() => setActiveKepemilikan(own)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  activeKepemilikan === own 
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-md' 
                    : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {own}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Hasil */}
      <div className="flex items-center justify-between mb-6 border-b border-slate-200 dark:border-slate-800 pb-4 transition-colors duration-300">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">
          Katalog Bahan Habis Pakai
        </h2>
        <span className="text-sm text-slate-500 dark:text-slate-400 font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm px-3 py-1 rounded-full transition-colors duration-300">
          {filteredData.length} item bahan
        </span>
      </div>

      {filteredData.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredData.map((item) => {
            const isHabis = item.stok <= 0;
            // Gunakan stok_minimum jika ada, fallback ke 5
            const stokMin = (item as any).stok_minimum ?? 5;
            const isKritis = !isHabis && item.stok <= stokMin;

            return (
              <div key={item.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg dark:hover:shadow-emerald-900/10 transition-all duration-300 group flex flex-col relative">
                
                {/* Lencana Kepemilikan */}
                <div className={`absolute top-3 right-3 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border backdrop-blur-sm z-10 transition-colors duration-300 ${
                  item.kategori_kepemilikan === 'Fasilitas Lab' 
                    ? 'bg-blue-50/90 dark:bg-blue-900/80 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800' 
                    : 'bg-purple-50/90 dark:bg-purple-900/80 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                }`}>
                  {item.kategori_kepemilikan}
                </div>

                {/* Gambar / Icon Bahan */}
                <div className="h-40 bg-slate-50 dark:bg-slate-800/50 p-4 flex items-center justify-center relative border-b border-slate-100 dark:border-slate-800 transition-colors duration-300">
                  {item.gambar ? (
                    <img src={item.gambar} alt={item.nama_barang} className={`w-full h-full object-contain transition duration-500 ${isHabis ? 'grayscale opacity-50 dark:opacity-30' : 'group-hover:scale-105'}`} />
                  ) : (
                    <span className={`text-4xl text-slate-300 dark:text-slate-600 ${isHabis ? 'grayscale opacity-50 dark:opacity-30' : ''}`}>
                      🧪
                    </span>
                  )}
                </div>
                
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest mb-1 transition-colors">
                    {item.kategori || 'Consumable'}
                  </span>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-1.5 leading-tight transition-colors">
                    {item.nama_barang}
                  </h3>
                  
                  {/* LOKASI SIMPAN */}
                  <div className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3 font-medium transition-colors">
                    <span className="shrink-0 text-slate-400 dark:text-slate-500">📍</span>
                    <span className="line-clamp-2 leading-snug">
                      {/* @ts-ignore */}
                      {item.lokasi_simpan || 'Lokasi belum diatur'}
                    </span>
                  </div>

                  {/* INFO KEPEMILIKAN */}
                  {item.kategori_kepemilikan === 'Pribadi/Proyek' && item.profiles?.nama_lengkap && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-100 dark:border-slate-700/50 mb-2 transition-colors">
                      👤 Penanggung Jawab: <strong className="text-slate-700 dark:text-slate-200">{item.profiles.nama_lengkap}</strong>
                    </p>
                  )}

                  {item.kategori_kepemilikan === 'Fasilitas Lab' && (
                    <p className="text-[11px] text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg border border-blue-100 dark:border-blue-900/50 mb-2 flex items-start sm:items-center gap-1.5 transition-colors">
                      <svg className="w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1v1H9V7zm5 0h1v1h-1V7zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1z" />
                      </svg>
                      <span><strong className="font-bold">Bahan umum riset</strong> (S&K Berlaku).</span>
                    </p>
                  )}
                  
                  <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center transition-colors duration-300">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold mb-0.5 transition-colors">
                        Stok Tersedia
                      </span>
                      
                      {/* INDIKATOR KONDISI STOK */}
                      <div className="flex items-center gap-1.5">
                        <span className={`text-lg font-black leading-none transition-colors ${
                          isHabis ? 'text-rose-500 dark:text-rose-400' : 
                          isKritis ? 'text-amber-500 dark:text-amber-400' : 'text-slate-700 dark:text-slate-200'
                        }`}>
                          {item.stok} <span className="text-xs font-medium">{item.satuan}</span>
                        </span>
                        
                        {isKritis && (
                          <span className="text-[8px] font-black bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded uppercase transition-colors">
                            Menipis
                          </span>
                        )}
                      </div>
                    </div>

                    {/* BUTTON AJUKAN / HABIS */}
                    {isHabis ? (
                      <button disabled className="bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 px-4 py-2.5 rounded-xl text-xs font-bold cursor-not-allowed border border-slate-200 dark:border-slate-700 transition-colors">
                        Stok Habis
                      </button>
                    ) : (
                      <Link 
                        href={`/inventaris/ajukan/${item.id}`}
                        className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/50 hover:bg-emerald-600 dark:hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white dark:hover:text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 hover:shadow-md"
                      >
                        Minta Bahan
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <span className="text-5xl mb-4 block">🧪</span>
          <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-1 transition-colors">Bahan Tidak Ditemukan</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm transition-colors">Coba gunakan kata kunci lain atau ubah filter kategori bahan.</p>
        </div>
      )}
    </section>
  );
}