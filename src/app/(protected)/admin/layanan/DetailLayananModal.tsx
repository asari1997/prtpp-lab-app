// src/app/(protected)/admin/layanan/DetailLayananModal.tsx
'use client';

import { useState } from 'react';

interface DetailLayananModalProps {
  type: 'k3' | 'lembur' | 'perpanjangan' | 'bebas_lab';
  item: any;
}

export default function DetailLayananModal({ type, item }: DetailLayananModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const formatTglLengkap = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
      >
        Detail
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-5 text-left">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                  {type === 'k3' ? 'Insiden K3' : type === 'lembur' ? 'Akses Lembur' : type === 'perpanjangan' ? 'Perpanjangan Riset' : 'Bebas Lab'}
                </span>
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
                  {item.profiles?.nama_lengkap || 'Periset'}
                </h3>
                <p className="text-xs text-slate-500">{item.profiles?.instansi || '-'}</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xl"
              >
                ✕
              </button>
            </div>

            {/* Content per Tipe Layanan */}
            <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
              
              {/* DETAIL K3 */}
              {type === 'k3' && (
                <>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Jenis Insiden</span>
                      <strong className="text-slate-800 dark:text-slate-100">{item.jenis_insiden}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Waktu Kejadian</span>
                      <strong>{formatTglLengkap(item.waktu_kejadian)}</strong>
                    </div>
                    <div className="col-span-2 mt-1">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Lokasi Kejadian</span>
                      <strong className="text-red-600 dark:text-red-400">📍 {item.lokasi_kejadian}</strong>
                    </div>
                  </div>

                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Kronologi Kejadian:</span>
                    <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 italic leading-relaxed">
                      "{item.deskripsi}"
                    </p>
                  </div>

                  {item.tindakan_sementara && (
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Tindakan Pertolongan Pertama:</span>
                      <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                        {item.tindakan_sementara}
                      </p>
                    </div>
                  )}

                  {/* Foto Lampiran Insiden */}
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-2">Foto Dokumentasi Insiden:</span>
                    {item.foto_insiden ? (
                      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex justify-center">
                        <img 
                          src={item.foto_insiden} 
                          alt="Foto Insiden K3" 
                          className="max-h-60 object-contain w-full"
                        />
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center text-slate-400 italic border border-slate-100 dark:border-slate-700">
                        Tidak ada foto dokumentasi yang diunggah pelapor.
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* DETAIL LEMBUR */}
              {type === 'lembur' && (
                <>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700 space-y-1">
                    <p>📅 <strong>Tanggal Lembur:</strong> {item.tanggal_lembur}</p>
                    <p>⏰ <strong>Waktu Akses:</strong> {item.waktu_mulai?.slice(0,5)} - {item.waktu_selesai?.slice(0,5)} WIB</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Tujuan / Urgensi Lembur:</span>
                    <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 italic">
                      "{item.tujuan_lembur}"
                    </p>
                  </div>
                </>
              )}

              {/* DETAIL PERPANJANGAN */}
              {type === 'perpanjangan' && (
                <>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Batas Akhir Lama</span>
                      <span className="line-through">{item.tanggal_berakhir_lama}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Batas Akhir Baru</span>
                      <strong className="text-orange-600">{item.tanggal_berakhir_baru}</strong>
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Alasan Perpanjangan:</span>
                    <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 italic mb-2">
                      "{item.alasan_perpanjangan}"
                    </p>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Target Capaian Tambahan:</span>
                    <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 italic">
                      "{item.target_capaian}"
                    </p>
                  </div>
                </>
              )}

              {/* DETAIL BEBAS LAB */}
              {type === 'bebas_lab' && (
                <>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 space-y-1">
                    <p className="font-bold text-slate-800 dark:text-slate-200 mb-2">Checklist Tanggung Jawab:</p>
                    <p>✓ Kebersihan area meja riset & fungsionalitas lab</p>
                    <p>✓ Pengembalian instrumen & peralatan peminjaman</p>
                    <p>✓ Penyerahan laporan akhir & data pengujian</p>
                  </div>
                </>
              )}

            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}