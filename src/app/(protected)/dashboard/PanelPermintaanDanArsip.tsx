// src/app/(protected)/dashboard/PanelPermintaanDanArsip.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Clock, CalendarPlus, FileCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import SuratLemburPDF from '../../../components/SuratLemburPDF';

interface Props {
  myRequests: any[];
  riwayatAlat: any[];
  lemburData: any[];
  perpanjanganData: any[];
  bebasLabData: any[];
  namaPemohon: string;
}

export default function PanelPermintaanDanArsip({ myRequests, riwayatAlat, lemburData, perpanjanganData, bebasLabData, namaPemohon }: Props) {
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showAllArchive, setShowAllArchive] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Helper aman untuk parse array JSON
  const parseArray = (dataVal: any) => {
    if (!dataVal) return [];
    if (Array.isArray(dataVal)) return dataVal;
    try {
      return JSON.parse(dataVal);
    } catch {
      return [];
    }
  };

  // 1. Sinkronisasi dengan memori browser (LocalStorage)
  useEffect(() => {
    const saved = localStorage.getItem('prtpp_arsip_ui');
    if (saved) setArchivedIds(JSON.parse(saved));
    setIsLoaded(true);
  }, []);

  const handleArsipkan = (uniqueId: string) => {
    const updated = [...archivedIds, uniqueId];
    setArchivedIds(updated);
    localStorage.setItem('prtpp_arsip_ui', JSON.stringify(updated));
    
    setToastMessage('Riwayat berhasil dipindahkan ke arsip.');
    setTimeout(() => { setToastMessage(null); }, 3000);
  };

  if (!isLoaded) return <div className="animate-pulse space-y-4"><div className="h-40 bg-slate-100 dark:bg-slate-800 rounded-3xl"></div></div>;

  // 2. Pemisahan Bahan (Aktif vs Arsip)
  const bahanAktif = myRequests?.filter(req => !archivedIds.includes(`bahan_${req.id}`)) || [];
  const bahanDiarsipkan = myRequests?.filter(req => archivedIds.includes(`bahan_${req.id}`)) || [];

  // 3. Normalisasi Data Layanan Administrasi (Disertai data raw lembur)
  const adminTerformat = [
    ...(lemburData || []).map(item => ({
      id: `lembur_${item.id}`,
      rawId: item.id,
      jenisData: 'lembur',
      jenis: 'Lembur / Kerja Libur',
      tanggal: item.created_at,
      status: item.status_pengajuan,
      detail: `Rencana tgl: ${item.tanggal_lembur} - ${item.tujuan_lembur}`,
      icon: Clock,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-100 dark:bg-orange-900/30',
      rawData: item
    })),
    ...(perpanjanganData || []).map(item => {
      let durasiHari = 0;
      if (item.tanggal_berakhir_lama && item.tanggal_berakhir_baru) {
        const tglLama = new Date(item.tanggal_berakhir_lama).getTime();
        const tglBaru = new Date(item.tanggal_berakhir_baru).getTime();
        durasiHari = Math.round((tglBaru - tglLama) / (1000 * 60 * 60 * 24));
      }
      return {
        id: `perp_${item.id}`,
        rawId: item.id,
        jenisData: 'perpanjangan',
        jenis: 'Perpanjangan Riset',
        tanggal: item.created_at,
        status: item.status_pengajuan,
        detail: `Tambahan ${durasiHari > 0 ? durasiHari : 0} hari - ${item.alasan_perpanjangan || '-'}`,
        icon: CalendarPlus,
        color: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-100 dark:bg-purple-900/30',
        rawData: item
      };
    }),
    ...(bebasLabData || []).map(item => ({
      id: `bebas_${item.id}`,
      rawId: item.id,
      jenisData: 'bebas_lab',
      jenis: 'Surat Bebas Lab',
      tanggal: item.created_at,
      status: item.status_pengajuan,
      detail: item.catatan_admin ? `Catatan Admin: ${item.catatan_admin}` : 'Pengecekan kebersihan dan alat',
      icon: FileCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-900/30',
      rawData: item
    }))
  ].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

  const adminAktif = adminTerformat.filter(item => !archivedIds.includes(item.id));
  const adminDiarsipkan = adminTerformat.filter(item => archivedIds.includes(item.id));

  // 4. Penggabungan Menjadi Arsip Terpadu
  const arsipTerpadu = [
    ...riwayatAlat.map(item => ({ id: `alat_${item.id}`, tipe: 'Instrumen', judul: item.katalog_alat?.nama_alat, tanggal: item.waktu_mulai_rencana, status: item.status_reservasi })),
    ...bahanDiarsipkan.map(req => ({ id: `bahan_${req.id}`, tipe: 'Bahan Lab', judul: req.katalog_inventaris?.nama_barang, tanggal: req.created_at, status: req.status_pengajuan })),
    ...adminDiarsipkan.map(item => ({ id: item.id, tipe: 'Administrasi', judul: item.jenis, tanggal: item.tanggal, status: item.status }))
  ].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

  const arsipDitampilkan = showAllArchive ? arsipTerpadu : arsipTerpadu.slice(0, 3);

  return (
    <div className="flex flex-col gap-10 relative">
      
      {/* SEKSI 1: PERMINTAAN BAHAN AKTIF */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
          <span className="w-2 h-7 bg-purple-600 dark:bg-purple-500 rounded-full"></span> Permintaan Bahan Saya
        </h2>
        <div className="space-y-4">
          {bahanAktif.length > 0 ? bahanAktif.map((req: any) => {
            const namaPemilik = req.katalog_inventaris?.profiles?.nama_lengkap || 'Admin Lab';
            let noWaRaw = req.katalog_inventaris?.profiles?.no_hp || '';
            let noWaValid = noWaRaw.replace(/[^0-9]/g, '');
            if (noWaValid.startsWith('0')) noWaValid = '62' + noWaValid.substring(1);
            else if (noWaValid.startsWith('+')) noWaValid = noWaValid.substring(1);
            const noWaFinal = noWaValid || '628174110461'; 

            const isSuccess = ['Disetujui', 'Selesai', 'Diambil', 'Diserahkan'].includes(req.status_pengajuan);
            const isRejected = ['Ditolak', 'Batal'].includes(req.status_pengajuan);
            const isArchivable = isSuccess || isRejected;

            const statusHost = req.persetujuan_host || 'Menunggu';
            const statusPemilik = req.persetujuan_pemilik || 'Menunggu';
            const isHostDone = ['Disetujui', 'Tidak Perlu'].includes(statusHost);

            const getStepStyle = (status: string, isNextStepReady: boolean = true) => {
              if (['Disetujui', 'Tidak Perlu', 'Selesai'].includes(status)) return { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30', icon: '✓' };
              if (status === 'Ditolak') return { color: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-100 dark:bg-rose-900/30', icon: '✕' };
              if (status === 'Menunggu' && isNextStepReady) return { color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', icon: '⏳' };
              return { color: 'text-slate-300 dark:text-slate-600', bg: 'bg-slate-100 dark:bg-slate-800', icon: '—' };
            };

            const stepHost = getStepStyle(statusHost);
            const stepPemilik = getStepStyle(statusPemilik, isHostDone);

            return (
              <div key={req.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex justify-between items-start mb-5">
                  <div>
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 transition-colors">{req.katalog_inventaris?.nama_barang}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                      {req.jumlah_diminta} {req.katalog_inventaris?.satuan} • {new Date(req.created_at).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border uppercase tracking-wider transition-colors ${
                      isSuccess ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' :
                      isRejected ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50' : 
                      'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                    }`}>
                      {req.status_pengajuan}
                    </span>

                    {isArchivable && (
                      <button onClick={() => handleArsipkan(`bahan_${req.id}`)} title="Selesai & Pindahkan ke Arsip" className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-all duration-200">
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 flex items-center justify-between text-[10px] sm:text-xs transition-colors">
                  <div className="flex flex-col items-center gap-1.5 text-emerald-600 dark:text-emerald-400 w-16 transition-colors"><div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center font-bold">✓</div><span className="font-bold text-center leading-tight">Diajukan</span></div>
                  <div className={`flex-1 h-1 rounded-full mx-1 transition-colors ${isHostDone ? 'bg-emerald-200 dark:bg-emerald-800' : 'bg-slate-200 dark:bg-slate-700'}`}></div>
                  <div className={`flex flex-col items-center gap-1.5 ${stepHost.color} w-16 transition-colors`}><div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${stepHost.bg}`}>{stepHost.icon}</div><span className="font-bold text-center leading-tight">ACC<br/>Host</span></div>
                  <div className={`flex-1 h-1 rounded-full mx-1 transition-colors ${statusPemilik === 'Disetujui' || isSuccess ? 'bg-emerald-200 dark:bg-emerald-800' : 'bg-slate-200 dark:bg-slate-700'}`}></div>
                  <div className={`flex flex-col items-center gap-1.5 ${stepPemilik.color} w-16 transition-colors`}><div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${stepPemilik.bg}`}>{stepPemilik.icon}</div><span className="font-bold text-center leading-tight">ACC<br/>Pemilik</span></div>
                </div>

                {req.status_pengajuan === 'Disetujui' && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2 transition-colors">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium text-center transition-colors">
                      Hubungi <strong className="text-slate-700 dark:text-slate-300">{namaPemilik}</strong> untuk serah terima bahan:
                    </p>
                    <a
                      href={`https://wa.me/${noWaFinal}?text=${encodeURIComponent(
                        `Halo Bapak/Ibu ${namaPemilik}, saya ${namaPemohon}. Pengajuan bahan *${req.katalog_inventaris?.nama_barang}* sebanyak ${req.jumlah_diminta} ${req.katalog_inventaris?.satuan} telah disetujui. Kapan dan di mana saya bisa mengambilnya?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-emerald-600 sm:bg-emerald-50 dark:sm:bg-emerald-900/20 sm:hover:bg-emerald-600 text-white sm:text-emerald-700 sm:hover:text-white font-bold py-2.5 rounded-xl transition-colors duration-300 border border-emerald-600 sm:border-emerald-200 dark:sm:border-emerald-900/50 sm:hover:border-transparent text-sm shadow-sm sm:shadow-none cursor-pointer"
                    >
                      Chat {namaPemilik.split(' ')[0]} via WA
                    </a>
                  </div>
                )}
              </div>
            );
          }) : (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-center transition-colors">
              <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Belum ada riwayat permintaan bahan aktif.</p>
            </div>
          )}
        </div>
      </section>

      {/* SEKSI 2: LAYANAN ADMINISTRASI AKTIF */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
          <span className="w-2 h-7 bg-blue-600 dark:bg-blue-500 rounded-full"></span> Status Layanan Administrasi
        </h2>
        {adminAktif.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-center transition-colors">
            <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Tidak ada pengajuan administrasi aktif.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {adminAktif.map((item) => {
              const Icon = item.icon;
              
              const isSuccess = ['Disetujui', 'Selesai'].includes(item.status);
              const isRejected = ['Ditolak', 'Batal'].includes(item.status);
              const isArchivable = isSuccess || isRejected;

              const raw = item.rawData;

              return (
                <div key={item.id} className="flex flex-col justify-between p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 gap-4 shadow-sm hover:shadow-md transition-all duration-300">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-xl flex-shrink-0 transition-colors ${item.bg} ${item.color}`}><Icon className="w-5 h-5" /></div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{item.jenis}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{item.detail}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-medium">
                          Diajukan: {new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:text-right flex-shrink-0">
                      <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        isSuccess ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' :
                        isRejected ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50' :
                        'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                      }`}>
                        {item.status}
                      </span>
                      
                      {isArchivable && (
                        <button onClick={() => handleArsipkan(item.id)} title="Pindahkan ke Arsip" className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-all duration-200">
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* TAMPILAN KARTU LEMBUR DISETUJUI */}
                  {item.jenisData === 'lembur' && isSuccess && raw && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                        <span>Beritahukan ke Host/Ketua Kelris dan Tim Pengamanan</span>
                      </div>

                      {/* TOMBOL UNDUH - ISOLASI DATA PER ID PENGAJUAN */}
                      <SuratLemburPDF
                        key={`pdf_lembur_${raw.id}`} // <- Menggunakan key unik per ID pengajuan
                        idPengajuan={raw.id}
                        data={{
                          id: raw.id,
                          nama_pemohon: raw.profiles?.nama_lengkap || namaPemohon || 'Periset',
                          nip_pemohon: raw.profiles?.nip || raw.profiles?.nim_nik || '-',
                          no_hp_pemohon: raw.profiles?.no_hp || '-',
                          tipe_user: raw.profiles?.tipe_user || '',
                          satuan_kerja: raw.profiles?.asal_kelris || raw.profiles?.instansi || 'PRTPP BRIN',
                          judul_penelitian: raw.judul_penelitian || '-',
                          tanggal_lembur: String(raw.tanggal_lembur), // <- Paksa cast ke String independen
                          waktu_mulai: raw.waktu_mulai?.slice(0, 5) || '16:00',
                          waktu_selesai: raw.waktu_selesai?.slice(0, 5) || '20:00',
                          tujuan_lembur: raw.tujuan_lembur || '-',
                          nomor_surat: raw.nomor_surat,
                          daftar_mahasiswa: parseArray(raw.daftar_mahasiswa),
                          daftar_pendamping: parseArray(raw.daftar_pendamping),
                          daftar_lab: parseArray(raw.daftar_lab),
                          nama_manajer_lab: 'Khoirun Nisa’, S.Si., M.Sc., Ph.D',
                          nip_manajer_lab: '197907142002122002'
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SEKSI 3: ARSIP TERPADU */}
      <section>
        <h2 className="text-lg font-bold text-slate-400 dark:text-slate-500 mb-4 uppercase tracking-widest text-sm transition-colors">Arsip Layanan & Instrumen</h2>
        <div className="space-y-3">
          {arsipDitampilkan.map((item) => (
            <div key={item.id} className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-center grayscale hover:grayscale-0 transition-all duration-300 opacity-70 hover:opacity-100">
              <div className="flex flex-col truncate max-w-[200px] sm:max-w-[250px]">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate transition-colors">{item.judul}</span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider">{item.tipe} • {item.status}</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-md transition-colors shrink-0">
                {new Date(item.tanggal).toLocaleDateString('id-ID')}
              </span>
            </div>
          ))}
          {arsipTerpadu.length === 0 && <p className="text-xs text-slate-400 dark:text-slate-500 italic transition-colors">Belum ada arsip riwayat.</p>}
        </div>
        
        {/* TOMBOL LIHAT SELENGKAPNYA */}
        {arsipTerpadu.length > 3 && (
          <button 
            onClick={() => setShowAllArchive(!showAllArchive)}
            className="w-full mt-4 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-all duration-300"
          >
            {showAllArchive ? 'Sembunyikan Sebagian' : `Lihat Selengkapnya (${arsipTerpadu.length - 3} riwayat lainnya)`}
          </button>
        )}
      </section>

      {/* ELEMEN UI TOAST NOTIFIKASI */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 px-5 py-3.5 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-emerald-500/20 text-emerald-400 dark:text-emerald-600 rounded-full p-1">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold">{toastMessage}</p>
          <button 
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-400 hover:text-white dark:hover:text-slate-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      )}
      
    </div>
  );
}