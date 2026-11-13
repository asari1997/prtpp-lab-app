// src/app/(protected)/admin/layanan/DetailLayananModal.tsx
'use client';

import { useState } from 'react';
import SuratLemburPDF from '../../../../components/SuratLemburPDF';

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

  const formatTglSaja = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  // Parsing JSON Array dari Database dengan Fallback Aman
  const parseJsonArray = (data: any) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const daftarLab = parseJsonArray(item.daftar_lab);
  const daftarMahasiswa = parseJsonArray(item.daftar_mahasiswa);
  const daftarPendamping = parseJsonArray(item.daftar_pendamping);

  // Resolusi Nama / ID Host untuk Bebas Lab (mendukung hasil join relasi maupun raw host_id)
  const hostDisplay =
    item.host?.nama_lengkap ||
    item.profiles_host?.nama_lengkap ||
    item.nama_host ||
    item.host_id ||
    'Tidak ada / Sivitas Internal Mandiri';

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
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-5 text-left max-h-[90vh] overflow-y-auto overscroll-contain">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                  {type === 'k3'
                    ? 'Insiden K3'
                    : type === 'lembur'
                    ? 'Form F-BRIN-02-02 (Lembur)'
                    : type === 'perpanjangan'
                    ? 'Perpanjangan Riset'
                    : 'Bebas Lab'}
                </span>
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
                  {item.profiles?.nama_lengkap || 'Periset'}
                </h3>
                <p className="text-xs text-slate-500">
                  {item.profiles?.instansi || item.profiles?.asal_kelris || '-'}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xl cursor-pointer"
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

              {/* DETAIL LEMBUR (F-BRIN-02-02) */}
              {type === 'lembur' && (
                <>
                  {/* TOMBOL UNDUH PDF DI BAGIAN ATAS */}
                  {item.status_pengajuan === 'Disetujui' ? (
                    <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row justify-between items-center gap-3">
                      <div>
                        <span className="font-extrabold text-emerald-800 dark:text-emerald-300 block text-xs">Izin Lembur Terkonfirmasi ✅</span>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Dokumen PDF resmi F-BRIN-02-02 siap diunduh untuk arsip / audit.</p>
                      </div>
                      
                      <SuratLemburPDF
                        idPengajuan={item.id}
                        data={{
                          nama_pemohon: item.profiles?.nama_lengkap || 'Periset',
                          nip_pemohon: item.profiles?.nip || item.profiles?.nim_nik || '-',
                          no_hp_pemohon: item.profiles?.no_hp || '-',
                          satuan_kerja: item.profiles?.asal_kelris || item.profiles?.instansi || 'PRTPP BRIN',
                          judul_penelitian: item.judul_penelitian || '-',
                          tanggal_lembur: item.tanggal_lembur,
                          waktu_mulai: item.waktu_mulai?.slice(0, 5) || '16:00',
                          waktu_selesai: item.waktu_selesai?.slice(0, 5) || '20:00',
                          tujuan_lembur: item.tujuan_lembur,
                          nomor_surat: item.nomor_surat,
                          daftar_mahasiswa: daftarMahasiswa,
                          daftar_pendamping: daftarPendamping,
                          daftar_lab: daftarLab,
                          nama_manajer_lab: 'Khoirun Nisa’, S.Si., M.Sc., Ph.D',
                          nip_manajer_lab: '197907142002122002'
                        }}
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px]">
                      ⏳ <strong>Status: {item.status_pengajuan}</strong>. Cetak PDF F-BRIN-02-02 akan aktif setelah pengajuan disetujui.
                    </div>
                  )}

                  {/* DETAIL INFORMASI PENELITIAN & JADWAL */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700 space-y-2">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Judul Penelitian</span>
                      <strong className="text-slate-800 dark:text-slate-100">{item.judul_penelitian || '-'}</strong>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Tanggal Lembur</span>
                        <strong>📅 {formatTglSaja(item.tanggal_lembur)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Waktu Akses</span>
                        <strong className="text-blue-600 dark:text-blue-400">
                          ⏰ {item.waktu_mulai?.slice(0, 5) || '-'} – {item.waktu_selesai?.slice(0, 5) || '-'} WIB
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* TUJUAN LEMBUR */}
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">Tujuan / Alasan Lembur:</span>
                    <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 italic leading-relaxed">
                      "{item.tujuan_lembur || '-'}"
                    </p>
                  </div>

                  {/* RINCIAN LAB */}
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">
                      Laboratorium yang Dipakai ({daftarLab.length}):
                    </span>
                    <ul className="list-disc pl-5 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                      {daftarLab.length > 0 ? (
                        daftarLab.map((lab: any, idx: number) => (
                          <li key={idx}>{typeof lab === 'string' ? lab : lab.nama_lab || JSON.stringify(lab)}</li>
                        ))
                      ) : (
                        <li className="italic text-slate-400">Tidak ada rincian lab</li>
                      )}
                    </ul>
                  </div>

                  {/* RINCIAN MAHASISWA & PENDAMPING */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">
                        Mahasiswa Mengikuti ({daftarMahasiswa.length}):
                      </span>
                      <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                        {daftarMahasiswa.length > 0 ? (
                          daftarMahasiswa.map((m: any, idx: number) => (
                            <p key={idx} className="text-[11px]">
                              • <strong>{m.nama || '-'}</strong> {m.nim ? `(${m.nim})` : ''}
                            </p>
                          ))
                        ) : (
                          <p className="italic text-slate-400 text-[11px]">Tidak ada mahasiswa</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100 block mb-1">
                        Periset Pendamping ({daftarPendamping.length}):
                      </span>
                      <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                        {daftarPendamping.length > 0 ? (
                          daftarPendamping.map((p: any, idx: number) => (
                            <p key={idx} className="text-[11px]">
                              • <strong>{p.nama || '-'}</strong> {p.nip ? `(${p.nip})` : ''}
                            </p>
                          ))
                        ) : (
                          <p className="italic text-slate-400 text-[11px]">Sivitas BRIN Mandiri</p>
                        )}
                      </div>
                    </div>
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
                  <div className="bg-blue-50/70 dark:bg-blue-950/30 p-3.5 rounded-xl border border-blue-100 dark:border-blue-900/50 space-y-1">
                    <span className="text-blue-600 dark:text-blue-400 block text-[10px] uppercase font-bold">
                      Peneliti Host Pembimbing (host_id)
                    </span>
                    <p className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                      👨‍🔬 {hostDisplay}
                    </p>
                    {item.host_id && hostDisplay !== item.host_id && (
                      <p className="text-[10px] font-mono text-slate-400">ID: {item.host_id}</p>
                    )}
                  </div>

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
                className="px-5 py-2 rounded-xl font-bold text-xs bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors cursor-pointer"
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