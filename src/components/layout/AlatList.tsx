'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface AlatListProps {
  initialData: any[];
  opsiKategori: string[];
  opsiLokasi: string[];
}

export default function AlatList({ initialData, opsiKategori, opsiLokasi }: AlatListProps) {
  const searchParams = useSearchParams();
  const searchQ = searchParams.get('q')?.toLowerCase() || '';

  const [activeKategori, setActiveKategori] = useState<string>('Semua');
  const [activeLokasi, setActiveLokasi] = useState<string>('');
  
  const [visibleCount, setVisibleCount] = useState(9);

  useEffect(() => {
    setVisibleCount(9);
  }, [activeKategori, activeLokasi, searchQ]);

  const filteredData = initialData.filter(alat => {
    const matchSearch = alat.nama_alat?.toLowerCase().includes(searchQ) || 
                        (alat.spesifikasi?.desc || '').toLowerCase().includes(searchQ);
    const matchKategori = activeKategori === 'Semua' || alat.kategori === activeKategori;
    const matchLokasi = activeLokasi === '' || alat.lokasi === activeLokasi;

    return matchSearch && matchKategori && matchLokasi;
  });

  const visibleData = filteredData.slice(0, visibleCount);
  const hasMore = visibleCount < filteredData.length;

  return (
    <div className="max-w-7xl mx-auto px-4">
      
      {/* --- BARIS FILTER --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        
        {/* 1A. Filter Kategori (Pills/Tombol Horizontal) - HANYA TAMPIL DI DESKTOP */}
        <div className="hidden md:flex gap-2 overflow-x-auto w-full md:w-auto hide-scrollbar">
          <button
            onClick={() => setActiveKategori('Semua')}
            className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
              activeKategori === 'Semua' 
                ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow-md' 
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Semua Instrumen
          </button>
          {opsiKategori.map(kat => (
            <button
              key={kat}
              onClick={() => setActiveKategori(kat)}
              className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
                activeKategori === kat 
                  ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-md' 
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {kat}
            </button>
          ))}
        </div>

        {/* 1B. Filter Kategori (Dropdown) - HANYA TAMPIL DI MOBILE */}
        <div className="w-full md:hidden shrink-0">
          <select
            value={activeKategori}
            onChange={(e) => setActiveKategori(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer appearance-none shadow-sm transition-colors duration-300"
            style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: `right 0.5rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em`, paddingRight: `2.5rem` }}
          >
            <option value="Semua">Semua Kategori Instrumen</option>
            {opsiKategori.map(kat => (
              <option key={kat} value={kat}>{kat}</option>
            ))}
          </select>
        </div>

        {/* Filter Lokasi (Dropdown) - TAMPIL DI SEMUA LAYAR */}
        <div className="w-full md:w-64 shrink-0">
          <select
            value={activeLokasi}
            onChange={(e) => setActiveLokasi(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer appearance-none shadow-sm transition-colors duration-300"
            style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: `right 0.5rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em`, paddingRight: `2.5rem` }}
          >
            <option value="">Semua Lokasi Lab</option>
            {opsiLokasi.map(lok => (
              <option key={lok} value={lok}>{lok}</option>
            ))}
          </select>
        </div>
      </div>

      {/* --- GRID KATALOG ALAT --- */}
      {filteredData.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
  {visibleData.map(alat => (
    <Link key={alat.id} href={`/katalog/${alat.id}`} className="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl dark:hover:shadow-blue-900/20 transition-all duration-300 flex flex-col h-full">
      {/* Gambar Alat */}
      <div className="h-48 bg-slate-100 dark:bg-slate-800 relative overflow-hidden shrink-0 transition-colors duration-300">
        {alat.spesifikasi?.gambar ? (
          <img src={alat.spesifikasi.gambar} alt={alat.nama_alat} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
          </div>
        )}

        {/* Badge Tanpa Booking (Kiri Atas) */}
        {alat.is_tanpa_booking && (
          <div className="absolute top-4 left-4">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm bg-emerald-600/90 text-white border border-white/20 backdrop-blur-sm flex items-center gap-1">
              <span>⚡</span> Tanpa Booking
            </span>
          </div>
        )}

        {/* Status Badge (Kanan Atas) */}
        <div className="absolute top-4 right-4">
          <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-sm border border-white/20 backdrop-blur-sm ${
            alat.status_operasional === 'Tersedia' ? 'bg-emerald-500/90 text-white' : 
            alat.status_operasional === 'Perbaikan' ? 'bg-amber-500/90 text-white' : 'bg-rose-500/90 text-white'
          }`}>
            {alat.status_operasional}
          </span>
        </div>
      </div>

      {/* Info Alat */}
      <div className="p-6 flex flex-col flex-1">
        <div className="mb-1">
          <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {alat.nama_alat}
          </h3>
        </div>
        
        <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 transition-colors">
          {alat.kategori}
        </p>

        {/* Deskripsi */}
        {alat.spesifikasi?.desc && (
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3 mb-4 transition-colors">
            {alat.spesifikasi.desc}
          </p>
        )}
        
        {/* Highlight Spek Kunci */}
        {alat.spesifikasi?.spekKunci?.label && (
          <div className="bg-blue-50/70 dark:bg-blue-900/20 rounded-xl px-4 py-2.5 mb-4 mt-auto border border-blue-100 dark:border-blue-900/50 flex justify-between items-center gap-3 transition-colors">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider truncate">
              {alat.spesifikasi.spekKunci.label}
            </span>
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 text-right whitespace-nowrap">
              {alat.spesifikasi.spekKunci.value}
            </span>
          </div>
        )}

        {/* Lokasi & CTA */}
        <div className={`pt-4 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 transition-colors ${!alat.spesifikasi?.spekKunci?.label ? 'mt-auto' : ''}`}>
          <div className="flex items-center gap-1.5 overflow-hidden">
            <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">{alat.lokasi}</span>
          </div>
          
          {/* Visual Button Dinamis */}
          <div className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all duration-300 flex items-center gap-1 ${
            alat.status_operasional === 'Tersedia'
              ? alat.is_tanpa_booking
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white dark:group-hover:bg-emerald-500'
                : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white dark:group-hover:bg-blue-500'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
          }`}>
            {alat.status_operasional === 'Tersedia' 
              ? (alat.is_tanpa_booking ? '⚡ Gunakan' : 'Reservasi') 
              : 'Detail'}
          </div>
        </div>
      </div>
    </Link>
  ))}
</div>

          {/* --- TOMBOL LOAD MORE --- */}
          {hasMore && (
            <div className="mt-12 flex justify-center">
              <button
                onClick={() => setVisibleCount(prev => prev + 9)}
                className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-600 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 px-8 py-3.5 rounded-full text-sm font-bold transition-all duration-300 flex items-center gap-2 shadow-sm"
              >
                Tampilkan Lebih Banyak
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path></svg>
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <span className="text-4xl mb-4 block">🧪</span>
          <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">Instrumen Kosong</p>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Belum ada instrumen untuk filter yang dipilih.</p>
        </div>
      )}
    </div>
  );
}