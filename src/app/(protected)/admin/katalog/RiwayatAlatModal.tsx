// src/app/(protected)/admin/katalog/RiwayatAlatModal.tsx
'use client';

import { useState } from 'react';
import { createClient } from '../../../../lib/supabase/client';

interface RiwayatAlatModalProps {
  alatId: string;
  namaAlat: string;
}

export default function RiwayatAlatModal({ alatId, namaAlat }: RiwayatAlatModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'reservasi' | 'logbook'>('reservasi');
  const [loading, setLoading] = useState(false);
  const [dataReservasi, setDataReservasi] = useState<any[]>([]);
  const [dataLogbook, setDataLogbook] = useState<any[]>([]);
  
  const supabase = createClient();

  const handleOpenModal = async () => {
    setIsOpen(true);
    setLoading(true);

    try {
      // 1. Ambil data Reservasi milik alat ini
      const { data: resData, error: errRes } = await supabase
        .from('jadwal_reservasi')
        .select(`
          id,
          waktu_mulai_rencana,
          waktu_selesai_rencana,
          waktu_mulai_aktual,
          waktu_selesai_aktual,
          status_reservasi,
          tujuan_riset,
          profiles!user_id ( nama_lengkap, instansi, no_hp )
        `)
        .eq('alat_id', alatId)
        .order('waktu_mulai_rencana', { ascending: false });

      if (errRes) console.error('Error Reservasi:', errRes);

      const listReservasi = resData || [];
      setDataReservasi(listReservasi);

      // 2. Ambil ID reservasi untuk fetching Logbook secara eksplisit
      const reservasiIds = listReservasi.map((item) => item.id);

      if (reservasiIds.length > 0) {
        // Fetch data logbook langsung berdasarkan daftar reservasi_id
        const { data: logData, error: errLog } = await supabase
          .from('logbook_penggunaan')
          .select('*')
          .in('reservasi_id', reservasiIds);

        if (errLog) console.error('Error Logbook:', errLog);

        // Gabungkan data logbook dengan profile periset dari reservasi
        const logbookCombined = (logData || []).map((logItem) => {
          const parentReservasi = listReservasi.find((r) => String(r.id) === String(logItem.reservasi_id));
          return {
            ...logItem,
            profiles: parentReservasi?.profiles,
            waktu_mulai_aktual: parentReservasi?.waktu_mulai_aktual || parentReservasi?.waktu_mulai_rencana,
            waktu_selesai_aktual: parentReservasi?.waktu_selesai_aktual || parentReservasi?.waktu_selesai_rencana,
          };
        });

        setDataLogbook(logbookCombined);
      } else {
        setDataLogbook([]);
      }

    } catch (err) {
      console.error('Gagal mengambil data riwayat alat:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatTgl = (iso: string) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleExportCSV = () => {
    const isReservasi = activeTab === 'reservasi';
    const sourceData = isReservasi ? dataReservasi : dataLogbook;

    if (sourceData.length === 0) {
      alert('Tidak ada data untuk diunduh.');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';

    if (isReservasi) {
      csvContent += 'Nama Periset,Instansi,Nomor HP,Waktu Mulai Rencana,Waktu Selesai Rencana,Status,Tujuan Riset\n';
      sourceData.forEach((row) => {
        const nama = `"${row.profiles?.nama_lengkap || ''}"`;
        const instansi = `"${row.profiles?.instansi || ''}"`;
        const noHp = `"${row.profiles?.no_hp || ''}"`;
        const mulai = `"${formatTgl(row.waktu_mulai_rencana)}"`;
        const selesai = `"${formatTgl(row.waktu_selesai_rencana)}"`;
        const status = `"${row.status_reservasi || ''}"`;
        const tujuan = `"${(row.tujuan_riset || '').replace(/"/g, '""')}"`;
        csvContent += `${nama},${instansi},${noHp},${mulai},${selesai},${status},${tujuan}\n`;
      });
    } else {
      csvContent += 'Nama Periset,Instansi,Waktu Mulai,Waktu Selesai,Kondisi Awal,Kondisi Akhir,Catatan Kendala\n';
      sourceData.forEach((row) => {
        const nama = `"${row.profiles?.nama_lengkap || ''}"`;
        const instansi = `"${row.profiles?.instansi || ''}"`;
        const mulai = `"${formatTgl(row.waktu_mulai_aktual)}"`;
        const selesai = `"${formatTgl(row.waktu_selesai_aktual)}"`;
        const kondAwal = `"${(row.kondisi_awal || '-').replace(/"/g, '""')}"`;
        const kondAkhir = `"${(row.kondisi_akhir || '-').replace(/"/g, '""')}"`;
        const kendala = `"${(row.catatan_kendala || '-').replace(/"/g, '""')}"`;
        csvContent += `${nama},${instansi},${mulai},${selesai},${kondAwal},${kondAkhir},${kendala}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Riwayat_${activeTab.toUpperCase()}_${namaAlat.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <button
        onClick={handleOpenModal}
        className="text-left font-bold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group cursor-pointer"
        title="Klik untuk melihat riwayat penggunaan"
      >
        <span className="group-hover:underline">{namaAlat}</span>
        <span className="ml-1.5 text-[10px] font-normal text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
          🔍 Riwayat
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]">
            
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span>📊 Riwayat Penggunaan:</span>
                  <span className="text-blue-600 dark:text-blue-400">{namaAlat}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Rekapitulasi jadwal reservasi dan logbook operasional alat.
                </p>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-rose-500 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Tab Controls */}
            <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('reservasi')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'reservasi'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  📅 Jadwal Reservasi ({dataReservasi.length})
                </button>
                <button
                  onClick={() => setActiveTab('logbook')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'logbook'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  📝 Logbook Penggunaan ({dataLogbook.length})
                </button>
              </div>

              <button
                onClick={handleExportCSV}
                disabled={loading || (activeTab === 'reservasi' ? dataReservasi.length === 0 : dataLogbook.length === 0)}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>📥</span> Unduh CSV ({activeTab.toUpperCase()})
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {loading ? (
                <div className="text-center py-12 text-slate-400 font-medium text-xs animate-pulse">
                  Memuat data riwayat alat...
                </div>
              ) : activeTab === 'reservasi' ? (
                dataReservasi.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase">
                          <th className="pb-3 px-2">Periset</th>
                          <th className="pb-3 px-2">Waktu Rencana</th>
                          <th className="pb-3 px-2">Status</th>
                          <th className="pb-3 px-2">Tujuan Riset</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {dataReservasi.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-3 px-2">
                              <p className="font-bold text-slate-800 dark:text-slate-200">{row.profiles?.nama_lengkap || 'Periset'}</p>
                              <p className="text-[10px] text-slate-400">{row.profiles?.instansi || '-'}</p>
                            </td>
                            <td className="py-3 px-2">
                              <p className="font-medium text-slate-700 dark:text-slate-300">{formatTgl(row.waktu_mulai_rencana)}</p>
                              <p className="text-[10px] text-slate-400">s/d {formatTgl(row.waktu_selesai_rencana)}</p>
                            </td>
                            <td className="py-3 px-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                row.status_reservasi === 'Selesai' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' :
                                row.status_reservasi === 'Disetujui' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' :
                                'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {row.status_reservasi}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                              {row.tujuan_riset || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400 text-xs italic">
                    Belum ada riwayat reservasi untuk alat ini.
                  </div>
                )
              ) : (
                dataLogbook.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase">
                          <th className="pb-3 px-2">Periset</th>
                          <th className="pb-3 px-2">Waktu Penggunaan</th>
                          <th className="pb-3 px-2">Kondisi Awal / Akhir</th>
                          <th className="pb-3 px-2">Catatan Kendala</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {dataLogbook.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-3 px-2">
                              <p className="font-bold text-slate-800 dark:text-slate-200">{log.profiles?.nama_lengkap || 'Periset'}</p>
                              <p className="text-[10px] text-slate-400">{log.profiles?.instansi || '-'}</p>
                            </td>
                            <td className="py-3 px-2">
                              <p className="font-medium text-slate-700 dark:text-slate-300">{formatTgl(log.waktu_mulai_aktual)}</p>
                              <p className="text-[10px] text-slate-400">s/d {formatTgl(log.waktu_selesai_aktual)}</p>
                            </td>
                            <td className="py-3 px-2">
                              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Awal: {log.kondisi_awal || '-'}</p>
                              <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">Akhir: {log.kondisi_akhir || '-'}</p>
                            </td>
                            <td className="py-3 px-2 text-slate-600 dark:text-slate-300">
                              <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60 text-[11px]">
                                {log.catatan_kendala || 'Tidak ada kendala.'}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400 text-xs italic">
                    Belum ada catatan logbook pengujian yang diisi.
                  </div>
                )
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-right">
              <button
                onClick={() => setIsOpen(false)}
                className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2 rounded-xl font-bold text-xs transition-colors"
              >
                Tutup Jendela
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}