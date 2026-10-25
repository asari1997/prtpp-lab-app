// src/app/(protected)/admin/inventaris/AdminInventarisTable.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import QrCodeBahanModal from '../../dashboard/QrCodeBahanModal';
import RiwayatStokModal from '../../dashboard/RiwayatStokModal';
import EditStokModal from '../../dashboard/EditStokModal';
import { deleteStokProyek } from '../../../../lib/actions/inventaris';

interface AdminInventarisTableProps {
  seluruhStok: any[];
}

export default function AdminInventarisTable({ seluruhStok }: AdminInventarisTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<any>(null);
  const [selectedEditStokItem, setSelectedEditStokItem] = useState<any>(null);
  const router = useRouter();

  const handleDelete = async (id: string, namaBarang: string) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus "${namaBarang}" dari katalog inventaris lab?`
    );

    if (!confirmed) return;

    setDeletingId(id);
    try {
      const res = await deleteStokProyek(id);
      if (res?.success) {
        router.refresh();
      } else {
        alert(res?.message || 'Gagal menghapus barang.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus data.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
              <th className="p-4 pl-6">Barang & Kategori</th>
              <th className="p-4">Kepemilikan</th>
              <th className="p-4">Lokasi Simpan</th>
              <th className="p-4 text-right">Stok</th>
              <th className="p-4 pr-6 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {seluruhStok && seluruhStok.length > 0 ? (
              seluruhStok.map((item: any) => {
                const isDeleting = deletingId === item.id;
                const stokMin = item.stok_minimum ?? 5;
                const isMenipis = item.stok <= stokMin;

                const isFasilitasLab =
                  item.kategori_kepemilikan === 'Fasilitas Lab' ||
                  !item.kategori_kepemilikan;

                const namaPemilikFix =
                  item.profiles?.nama_lengkap ||
                  (isFasilitasLab ? 'Fasilitas Lab' : 'Periset Lab');

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                      isDeleting ? 'opacity-40 pointer-events-none' : ''
                    }`}
                  >
                    {/* BARANG & KATEGORI */}
                    <td className="p-4 pl-6">
                      <button
                        type="button"
                        onClick={() => setSelectedHistoryItem(item)}
                        className="text-left font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline text-sm transition-colors cursor-pointer group flex items-center gap-1.5"
                        title="Klik untuk melihat riwayat stok"
                      >
                        <span>{item.nama_barang}</span>
                        <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          📜
                        </span>
                      </button>
                      <span className="inline-block mt-0.5 text-[10px] font-extrabold uppercase text-slate-400 dark:text-slate-500">
                        {item.kategori || 'Lainnya'}
                      </span>
                    </td>

                    {/* KEPEMILIKAN */}
                    <td className="p-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border ${
                          isFasilitasLab
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50'
                            : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50'
                        }`}
                      >
                        {item.kategori_kepemilikan || 'Fasilitas Lab'}
                      </span>
                      {item.profiles?.nama_lengkap && (
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                          {item.profiles.nama_lengkap}
                        </p>
                      )}
                    </td>

                    {/* LOKASI SIMPAN */}
                    <td className="p-4 font-semibold text-slate-600 dark:text-slate-300">
                      📍 {item.lokasi_simpan || 'Lab Utama'}
                    </td>

                    {/* STOK */}
                    <td className="p-4 text-right">
                      <div className="flex flex-col items-end">
                        <span
                          className={`text-base font-black ${
                            item.stok <= 0
                              ? 'text-slate-400 dark:text-slate-600'
                              : isMenipis
                              ? 'text-rose-500 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {item.stok} <span className="text-[10px] font-bold uppercase text-slate-400">{item.satuan}</span>
                        </span>
                        {isMenipis && (
                          <span className="text-[9px] font-bold text-rose-500 dark:text-rose-400">
                            Min: {stokMin}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* AKSI */}
                    <td className="p-4 pr-6 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {isFasilitasLab ? (
                          <>
                            {/* 1. TOMBOL QR CODE */}
                            <div className="[&_button]:!opacity-100 [&_button]:!p-2 [&_button]:!bg-transparent [&_button]:!text-emerald-600 [&_button]:hover:!bg-emerald-50 dark:[&_button]:!text-emerald-400 dark:[&_button]:hover:!bg-emerald-950/40 [&_button]:!rounded-xl transition-colors">
                              <QrCodeBahanModal
                                id={item.id}
                                namaBarang={item.nama_barang}
                                kategori={item.kategori}
                                lokasiSimpan={item.lokasi_simpan}
                                kategoriKepemilikan={item.kategori_kepemilikan || 'Fasilitas Lab'}
                                namaPemilik={namaPemilikFix}
                              />
                            </div>

                            {/* 2. TOMBOL EDIT STOK MODAL (SAMA SEPERTI DASHBOARD) */}
                            <button
                              type="button"
                              onClick={() => setSelectedEditStokItem(item)}
                              className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30 rounded-xl transition-colors cursor-pointer"
                              title="Update Stok & Stok Minimum"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                            </button>

                            {/* 3. TOMBOL HAPUS */}
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id, item.nama_barang)}
                              className="p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/30 rounded-xl transition-colors cursor-pointer"
                              title="Hapus Barang Lab"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </>
                        ) : (
                          <div
                            className="flex items-center gap-1 opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700"
                            title="Bahan Proyek Pribadi Periset (Dikendalikan oleh pemilik bahan)"
                          >
                            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                              />
                            </svg>
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Terkunci</span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400 dark:text-slate-500">
                  Tidak ada data inventaris yang ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL RIWAYAT STOK */}
      {selectedHistoryItem && (
        <RiwayatStokModal
          inventarisId={selectedHistoryItem.id}
          namaBarang={selectedHistoryItem.nama_barang}
          satuan={selectedHistoryItem.satuan}
          onClose={() => setSelectedHistoryItem(null)}
        />
      )}

      {/* MODAL EDIT STOK INSTAN */}
      {selectedEditStokItem && (
        <EditStokModal
          item={selectedEditStokItem}
          onClose={() => setSelectedEditStokItem(null)}
        />
      )}
    </div>
  );
}