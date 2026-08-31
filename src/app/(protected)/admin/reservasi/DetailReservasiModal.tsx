// src/app/(protected)/admin/reservasi/DetailReservasiModal.tsx
'use client';

import { useState } from 'react';

export default function DetailReservasiModal({ item }: { item: any }) {
  const [isOpen, setIsOpen] = useState(false);

  const formatTgl = (tgl: string) => {
    if (!tgl) return '-';
    return new Date(tgl).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  // Format nomor WhatsApp ke format internasional (62xxxx)
  const formatWANumber = (noHp: string | undefined | null) => {
    if (!noHp) return null;
    let cleaned = noHp.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    } else if (cleaned.startsWith('8')) {
      cleaned = '62' + cleaned;
    }
    return cleaned;
  };

  // Cek apakah user adalah eksternal
  const isEksternal = item.profiles?.tipe_user?.toLowerCase().includes('eksternal') || item.profiles?.tipe_user?.toLowerCase().includes('mahasiswa');

  // Dapatkan Asal Kelris (Internal dari profil user, Eksternal dari Host pendamping)
  const asalKelris = isEksternal 
    ? (item.host?.asal_kelris || item.profiles?.asal_kelris || '-') 
    : (item.profiles?.asal_kelris || '-');

  const waPeriset = formatWANumber(item.profiles?.no_hp);
  const waHost = formatWANumber(item.host?.no_hp);
  const namaAlat = item.katalog_alat?.nama_alat || 'Alat Laboratorium';

  // Template Pesan WhatsApp
  const pesanWAPeriset = encodeURIComponent(
    `Halo ${item.profiles?.nama_lengkap || 'Periset'}, terkait pengajuan reservasi instrumen *${namaAlat}* di Lab PRTPP BRIN GK...`
  );

  const pesanWAHost = encodeURIComponent(
    `Halo ${item.host?.nama_lengkap || 'Bpk/Ibu Host'}, izin konfirmasi terkait ajuan reservasi alat *${namaAlat}* oleh periset bimbingan Anda (${item.profiles?.nama_lengkap || 'Periset'})...`
  );

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="w-full text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline mt-2 bg-blue-50 dark:bg-blue-900/30 py-1 rounded transition-colors"
      >
        Lihat Detail
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-lg p-6 md:p-8 my-8 relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
              Detail Pengajuan Reservasi
            </h2>

            <div className="space-y-4 text-sm text-left">
              {/* Baris Periset */}
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 items-center">
                <span className="text-slate-500 font-bold col-span-1">Periset</span>
                <div className="col-span-2 flex items-center justify-between gap-2">
                  <span className="text-slate-800 dark:text-slate-200 font-medium">
                    {item.profiles?.nama_lengkap} ({item.profiles?.tipe_user})
                  </span>
                  {waPeriset ? (
                    <a
                      href={`https://wa.me/${waPeriset}?text=${pesanWAPeriset}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Hubungi Periset via WhatsApp"
                      className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-xs transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                      </svg>
                      WA
                    </a>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">No WA -</span>
                  )}
                </div>
              </div>

              {/* Asal Kelompok Riset (Kelris) */}
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Kelompok Riset</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium flex items-center gap-1.5">
                  <span className="text-blue-600 dark:text-blue-400 font-bold">
                    {asalKelris}
                  </span>
                  {isEksternal && asalKelris !== '-' && (
                    <span className="text-[10px] text-slate-400 font-normal">(Host Kelris)</span>
                  )}
                </span>
              </div>
              
              {/* Menampilkan Host jika Periset Eksternal */}
              {isEksternal && (
                <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 items-center">
                  <span className="text-slate-500 font-bold col-span-1">Host Pembimbing</span>
                  <div className="col-span-2 flex items-center justify-between gap-2">
                    <span className="text-slate-800 dark:text-slate-200 font-medium">
                      {item.host?.nama_lengkap || '-'}
                    </span>
                    {waHost ? (
                      <a
                        href={`https://wa.me/${waHost}?text=${pesanWAHost}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Hubungi Host via WhatsApp"
                        className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-xs transition-colors shrink-0"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                        </svg>
                        WA Host
                      </a>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">No WA -</span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Alat</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.katalog_alat?.nama_alat}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Lokasi Lab</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{item.katalog_alat?.lokasi || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Waktu Mulai</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.waktu_mulai_rencana)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Waktu Selesai</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.waktu_selesai_rencana)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-slate-500 font-bold col-span-1">Diajukan Pada</span>
                <span className="text-slate-800 dark:text-slate-200 col-span-2 font-medium">{formatTgl(item.created_at)}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2">
                <span className="text-slate-500 font-bold">Tujuan / Detail Penggunaan Alat:</span>
                <p className="text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  {item.tujuan_riset || <span className="italic text-slate-400">Tidak ada keterangan detail yang diberikan.</span>}
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setIsOpen(false)} 
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 px-6 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer"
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