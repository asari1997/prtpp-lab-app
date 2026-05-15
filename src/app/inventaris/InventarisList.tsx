'use client';

import { useState, useMemo } from 'react';
import { KatalogInventaris } from '../../types/database.types';
import Link from 'next/link';

export default function InventarisList({ initialData, searchQuery }: { initialData: KatalogInventaris[], searchQuery: string }) {
  const [activeKategori, setActiveKategori] = useState('Semua');
  const [activeKepemilikan, setActiveKepemilikan] = useState('Semua');

  const categories = ['Semua', 'Bahan Kimia', 'Alat Gelas', 'Micropipet', 'Lainnya'];
  const ownerships = ['Semua', 'Fasilitas Lab', 'Pribadi/Proyek'];

  const filteredData = useMemo(() => {
    return initialData.filter(item => {
      // 1. Perbaikan: Masukkan filter dari searchQuery teks
      const matchSearch = !searchQuery || item.nama_barang?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchKategori = activeKategori === 'Semua' || item.kategori === activeKategori;
      const matchKepemilikan = activeKepemilikan === 'Semua' || item.kategori_kepemilikan === activeKepemilikan;
      
      return matchSearch && matchKategori && matchKepemilikan;
    });
  }, [initialData, activeKategori, activeKepemilikan, searchQuery]);

  return (
    <section className="max-w-7xl mx-auto px-4">
      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex-1">
          <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Kategori Barang</label>
          <div className="flex flex-wrap gap-2">
            {categories.map(kat => (
              <button 
                key={kat} onClick={() => setActiveKategori(kat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${activeKategori === kat ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
              >
                {kat}
              </button>
            ))}
          </div>
        </div>
        <div className="w-px bg-slate-200 hidden md:block"></div>
        <div className="flex-1">
          <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Kepemilikan</label>
          <div className="flex flex-wrap gap-2">
            {ownerships.map(own => (
              <button 
                key={own} onClick={() => setActiveKepemilikan(own)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${activeKepemilikan === own ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
              >
                {own}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Hasil */}
      <div className="flex items-center justify-between mb-6 border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-800">Daftar Inventaris</h2>
        <span className="text-sm text-slate-500 font-medium bg-white border border-slate-200 shadow-sm px-3 py-1 rounded-full">
          {filteredData.length} barang
        </span>
      </div>

      {filteredData.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredData.map((item) => {
            const isHabis = item.stok <= 0;
            const isKritis = !isHabis && item.stok <= 5; // Anggap < 5 adalah stok kritis

            return (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition group flex flex-col relative">
                
                {/* Lencana Kepemilikan */}
                <div className={`absolute top-3 right-3 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border backdrop-blur-sm z-10 ${
                  item.kategori_kepemilikan === 'Fasilitas Lab' ? 'bg-blue-50/90 text-blue-700 border-blue-200' : 'bg-purple-50/90 text-purple-700 border-purple-200'
                }`}>
                  {item.kategori_kepemilikan}
                </div>

                <div className="h-40 bg-slate-50 p-4 flex items-center justify-center relative border-b border-slate-100">
                  {item.gambar ? (
                    <img src={item.gambar} alt={item.nama_barang} className={`w-full h-full object-contain transition duration-500 ${isHabis ? 'grayscale opacity-50' : 'group-hover:scale-105'}`} />
                  ) : (
                    <span className={`text-4xl text-slate-300 ${isHabis ? 'grayscale opacity-50' : ''}`}>📦</span>
                  )}
                </div>
                
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">{item.kategori}</span>
                  <h3 className="font-bold text-slate-800 mb-1.5 leading-tight">{item.nama_barang}</h3>
                  
                  {/* PENAMBAHAN LOKASI */}
                  <div className="flex items-start gap-1.5 text-xs text-slate-500 mb-3 font-medium">
                    <span className="shrink-0 text-slate-400">📍</span>
                    <span className="line-clamp-2 leading-snug">
                      {/* Pastikan kolom lokasi_simpan ada di database Anda */}
                      {/* @ts-ignore */}
                      {item.lokasi_simpan || 'Lokasi belum diatur'}
                    </span>
                  </div>

                  {/* INFO KEPEMILIKAN & STATUS PENGGUNAAN */}
                  
                  {/* Kondisi 1: Jika Barang Milik Pribadi/Proyek */}
                  {item.kategori_kepemilikan === 'Pribadi/Proyek' && item.profiles?.nama_lengkap && (
                    <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 mb-2">
                      👤 Milik: <strong className="text-slate-700">{item.profiles.nama_lengkap}</strong>
                    </p>
                  )}

                  {/* Kondisi 2: Jika Barang Fasilitas Lab (BARU) */}
                  {item.kategori_kepemilikan === 'Fasilitas Lab' && (
                    <p className="text-[11px] text-blue-700 bg-blue-50 p-2 rounded-lg border border-blue-100 mb-2 flex items-start sm:items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1v1H9V7zm5 0h1v1h-1V7zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1z" />
                      </svg>
                      <span><strong className="font-bold">Tersedia untuk riset</strong> (S&K Berlaku).</span>
                    </p>
                  )}
                  
                  <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Stok Tersedia</span>
                      
                      {/* LOGIKA WARNA STOK */}
                      <div className="flex items-center gap-1.5">
                        <span className={`text-lg font-black leading-none ${
                          isHabis ? 'text-rose-500' : 
                          isKritis ? 'text-amber-500' : 'text-slate-700'
                        }`}>
                          {item.stok} <span className="text-xs font-medium">{item.satuan}</span>
                        </span>
                        
                        {/* Lencana Kritis */}
                        {isKritis && (
                          <span className="text-[8px] font-black bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded uppercase">Menipis</span>
                        )}
                      </div>
                    </div>

                    {/* SMART CTA BUTTON */}
                    {isHabis ? (
                      <button disabled className="bg-slate-100 text-slate-400 px-4 py-2.5 rounded-xl text-xs font-bold cursor-not-allowed border border-slate-200">
                        Habis
                      </button>
                    ) : (
                      <Link 
                        href={`/inventaris/ajukan/${item.id}`}
                        className="bg-emerald-50 border border-emerald-100 hover:bg-emerald-600 text-emerald-700 hover:text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 hover:shadow-md"
                      >
                        Ajukan
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
          <span className="text-5xl mb-4 block">🫙</span>
          <h3 className="text-lg font-bold text-slate-700 mb-1">Barang Tidak Ditemukan</h3>
          <p className="text-slate-500 text-sm">Coba gunakan kata kunci atau ubah kombinasi filter Anda.</p>
        </div>
      )}
    </section>
  );
}