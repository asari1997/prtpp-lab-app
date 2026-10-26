// src/app/(protected)/dashboard/InventoryActionButtons.tsx
'use client';

import { useState, useTransition } from 'react';
import { updateStatusPengajuan } from '../../../lib/actions/inventaris';

interface Props {
  id: string;
  peran: 'host' | 'pemilik';
  detail?: {
    namaPemohon?: string;
    instansiPemohon?: string;
    namaBarang?: string;
    jumlahDiminta?: number;
    satuanBarang?: string;
    kategoriKepemilikan?: string;
    namaPemilik?: string;
    lokasiSimpan?: string;
    catatanPemohon?: string;
  };
}

export default function InventoryActionButtons({ id, peran, detail }: Props) {
  const [isPending, startTransition] = useTransition();
  const [modalAction, setModalAction] = useState<'Disetujui' | 'Ditolak' | null>(null);
  const [catatan, setCatatan] = useState('');

  const handleConfirmAction = () => {
    if (!modalAction) return;

    startTransition(async () => {
      const result = await updateStatusPengajuan(id, peran, modalAction, catatan);
      if (result && !result.success) {
        alert(result.message);
      } else {
        setModalAction(null);
        setCatatan('');
      }
    });
  };

  // Safe Guard dengan Optional Chaining
  const isFasilitasLab = detail?.kategoriKepemilikan === 'Fasilitas Lab';

  return (
    <>
      <div className="flex gap-2 mt-3">
        <button
          type="button"
          onClick={() => setModalAction('Disetujui')}
          disabled={isPending}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold py-2 rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer"
        >
          Setujui
        </button>
        <button
          type="button"
          onClick={() => setModalAction('Ditolak')}
          disabled={isPending}
          className="flex-1 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-extrabold py-2 rounded-xl transition disabled:opacity-50 cursor-pointer"
        >
          Tolak
        </button>
      </div>

      {/* MODAL KONFIRMASI DETAIL */}
      {modalAction && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-5 text-left border border-slate-100 dark:border-slate-800 relative">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">
                  Konfirmasi {modalAction === 'Disetujui' ? 'Persetujuan' : 'Penolakan'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tinjau rincian pengajuan bahan sebelum memproses keputusan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAction(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* RINGKASAN INFORMASI PENGAJUAN */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3 text-xs">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Pemohon (Mahasiswa/Bimbingan)</p>
                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">{detail?.namaPemohon || 'Tidak Diketahui'}</p>
                {detail?.instansiPemohon && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{detail.instansiPemohon}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">Nama Bahan</p>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{detail?.namaBarang || '-'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">Jumlah Diminta</p>
                  <p className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                    {detail?.jumlahDiminta || 0} {detail?.satuanBarang || ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">Kepemilikan</p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-0.5 ${
                      isFasilitasLab
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {detail?.kategoriKepemilikan || 'Fasilitas Lab'}
                  </span>
                  {!isFasilitasLab && detail?.namaPemilik && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Punya: {detail.namaPemilik}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">Lokasi Simpan</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    📍 {detail?.lokasiSimpan || 'Lab Utama'}
                  </p>
                </div>
              </div>

              {detail?.catatanPemohon && (
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">Keperluan / Catatan Pemohon</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 italic mt-0.5">
                    "{detail.catatanPemohon}"
                  </p>
                </div>
              )}
            </div>

            {/* FIELD CATATAN PENINJAU */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                Catatan {peran === 'host' ? 'Pembimbing' : 'Pemilik'} (Opsional)
              </label>
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder={
                  modalAction === 'Disetujui'
                    ? 'Contoh: Disetujui untuk pengujian tahap 1.'
                    : 'Contoh: Stok sedang tidak mencukupi.'
                }
                rows={2}
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setModalAction(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmAction}
                className={`flex-[2] py-2.5 text-xs font-black text-white rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer ${
                  modalAction === 'Disetujui'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isPending ? 'Memproses...' : `Ya, ${modalAction}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}