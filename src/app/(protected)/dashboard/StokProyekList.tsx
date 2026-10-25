// src/app/(protected)/dashboard/StokProyekList.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import EditStokModal from './EditStokModal';
import QrCodeBahanModal from './QrCodeBahanModal';
import RiwayatStokModal from './RiwayatStokModal';
import { deleteStokProyek } from '../../../lib/actions/inventaris';
import { useRouter } from 'next/navigation';

interface StokProyekListProps {
  myStock: any[];
  namaUser?: string;
}

const ITEMS_PER_PAGE = 5;

export default function StokProyekList({ myStock, namaUser }: StokProyekListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const router = useRouter();

  // Reset ke halaman 1 saat pengguna mengetik kata kunci pencarian
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // 1. Filter pencarian berdasarkan nama, kategori, atau lokasi
  const filteredStock = useMemo(() => {
    if (!searchQuery.trim()) return myStock;
    const query = searchQuery.toLowerCase();
    return myStock.filter(
      (inv) =>
        inv.nama_barang?.toLowerCase().includes(query) ||
        inv.kategori?.toLowerCase().includes(query) ||
        inv.lokasi_simpan?.toLowerCase().includes(query)
    );
  }, [myStock, searchQuery]);

  // 2. Hitung total halaman & potong data sesuai halaman aktif (Paginasi)
  const totalPages = Math.ceil(filteredStock.length / ITEMS_PER_PAGE) || 1;
  const paginatedStock = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredStock.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredStock, currentPage]);

  // Handler Hapus Item
  const handleDelete = async (id: string, namaBarang: string) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus bahan "${namaBarang}" dari katalog stok?`
    );

    if (!confirmed) return;

    setDeletingId(id);
    try {
      const res = await deleteStokProyek(id);
      if (res?.success) {
        router.refresh();
      } else {
        alert(res?.message || 'Gagal menghapus bahan.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus bahan.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* INPUT PENCARIAN */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari bahan, kategori, atau lokasi..."
          className="w-full pl-10 pr-8 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all shadow-sm"
        />
        <svg
          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {/* DAFTAR STOK */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
        <div className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors duration-300">
          {paginatedStock && paginatedStock.length > 0 ? (
            paginatedStock.map((inv: any) => {
              const namaPemilikFix =
                inv.profiles?.nama_lengkap ||
                inv.nama_pemilik ||
                inv.pemilik ||
                namaUser ||
                '-';

              const isDeleting = deletingId === inv.id;

              return (
                <div
                  key={inv.id}
                  className={`p-4 sm:p-5 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-300 group ${
                    isDeleting ? 'opacity-40 pointer-events-none' : ''
                  }`}
                >
                  <div className="pr-2">
                    {/* NAMA BAHAN (DAPAT DIKLIK UNTUK RIWAYAT) */}
                    <button
                      type="button"
                      onClick={() => setSelectedHistoryItem(inv)}
                      className="text-left font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline text-sm transition-colors cursor-pointer group/title flex items-center gap-1.5"
                      title="Klik untuk melihat riwayat stok"
                    >
                      <span>{inv.nama_barang}</span>
                      <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500 opacity-0 group-hover/title:opacity-100 transition-opacity">
                        📜
                      </span>
                    </button>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mt-0.5 transition-colors">
                      {inv.kategori || 'Umum'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <div className="text-right mr-1 sm:mr-2">
                      <span
                        className={`text-lg font-black transition-colors ${
                          inv.stok <= 0
                            ? 'text-slate-400 dark:text-slate-600'
                            : inv.stok <= (inv.stok_minimum ?? 5)
                            ? 'text-rose-500 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {inv.stok}
                      </span>
                      <span className="text-[10px] ml-1 text-slate-500 dark:text-slate-400 font-bold uppercase transition-colors">
                        {inv.satuan}
                      </span>
                    </div>

                    {/* QR CODE BAHAN */}
                    <QrCodeBahanModal
                      id={inv.id}
                      namaBarang={inv.nama_barang}
                      kategori={inv.kategori}
                      lokasiSimpan={inv.lokasi_simpan}
                      kategoriKepemilikan={inv.kategori_kepemilikan || 'Pribadi'}
                      namaPemilik={namaPemilikFix}
                    />

                    {/* EDIT STOK */}
                    <button
                      type="button"
                      onClick={() => setSelectedItem(inv)}
                      className="p-2 sm:p-2 bg-slate-100 dark:bg-slate-800 sm:bg-transparent dark:sm:bg-transparent sm:text-slate-400 dark:sm:text-slate-500 text-blue-600 dark:text-blue-400 hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white dark:hover:text-white rounded-xl transition-all opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
                      title="Update Stok"
                    >
                      <svg
                        className="w-4 h-4 sm:w-4 sm:h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.5"
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>

                    {/* HAPUS BAHAN */}
                    <button
                      type="button"
                      onClick={() => handleDelete(inv.id, inv.nama_barang)}
                      disabled={isDeleting}
                      className="p-2 sm:p-2 bg-slate-100 dark:bg-slate-800 sm:bg-transparent dark:sm:bg-transparent sm:text-slate-400 dark:sm:text-slate-500 text-rose-600 dark:text-rose-400 hover:bg-rose-600 dark:hover:bg-rose-500 hover:text-white dark:hover:text-white rounded-xl transition-all opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
                      title="Hapus Bahan"
                    >
                      <svg
                        className="w-4 h-4 sm:w-4 sm:h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="p-8 text-center text-sm text-slate-400 dark:text-slate-500 transition-colors">
              {searchQuery
                ? `Bahan "${searchQuery}" tidak ditemukan.`
                : 'Belum ada bahan proyek yang dicatat.'}
            </p>
          )}
        </div>

        {/* CONTROLLER PAGINASI */}
        {filteredStock.length > ITEMS_PER_PAGE && (
          <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
              >
                ← Prev
              </button>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL EDIT STOK */}
      {selectedItem && (
        <EditStokModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {/* MODAL RIWAYAT STOK */}
      {selectedHistoryItem && (
        <RiwayatStokModal
          inventarisId={selectedHistoryItem.id}
          namaBarang={selectedHistoryItem.nama_barang}
          satuan={selectedHistoryItem.satuan}
          onClose={() => setSelectedHistoryItem(null)}
        />
      )}
    </div>
  );
}