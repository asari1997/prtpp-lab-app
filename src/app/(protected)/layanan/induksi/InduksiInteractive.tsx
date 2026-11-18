// src/app/(protected)/layanan/induksi/InduksiInteractive.tsx
'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { saveHasilInduksi } from '../../../../lib/actions/layanan';
import { BANK_SOAL_INDUKSI, SoalInduksi } from './bankSoalInduksi';

const JUMLAH_SOAL_UJIAN = 40;
const DURASI_TES_DETIK = 40 * 60; // 40 Menit

const MODUL_PDF = [
  {
    id: 'profil',
    judul: '1. Pengenalan Lab (LPG)',
    subjudul: 'Profil Gedung, Fasilitas & Instrumen',
    drivePreviewUrl: 'https://drive.google.com/file/d/1nF37qsoNcN34_vb9dFzwHhkrPQg8hjLo/preview',
    driveViewUrl: 'https://drive.google.com/file/d/1nF37qsoNcN34_vb9dFzwHhkrPQg8hjLo/view',
  },
  {
    id: 'tatib',
    judul: '2. Tata Tertib Lab BRIN',
    subjudul: 'Aturan Akses, Logbook & Etika Riset',
    drivePreviewUrl: 'https://drive.google.com/file/d/1AZyiM5a7FFZ0442MiJN5blNQ9KwvCGTJ/preview',
    driveViewUrl: 'https://drive.google.com/file/d/1AZyiM5a7FFZ0442MiJN5blNQ9KwvCGTJ/view',
  },
  {
    id: 'k3',
    judul: '3. K3 Laboratorium Pangan',
    subjudul: 'Simbol GHS, APD, APAR & Tanggap Darurat',
    drivePreviewUrl: 'https://drive.google.com/file/d/13RmgrvHjzLuXfUhbh8feEVbPLU1fFndU/preview',
    driveViewUrl: 'https://drive.google.com/file/d/GANTI_ID_PDF_K3_LAB/view',
  },
];

// Acak urutan soal (Fisher-Yates) sekaligus acak urutan opsi A-D tanpa kehilangan kunci jawaban
function buatPaketSoalAcak(sumber: SoalInduksi[], jumlah: number): SoalInduksi[] {
  const salinan = [...sumber];
  for (let i = salinan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [salinan[i], salinan[j]] = [salinan[j], salinan[i]];
  }

  return salinan.slice(0, Math.min(jumlah, salinan.length)).map((soal) => {
    const opsiDenganStatus = soal.opsi.map((teks, idx) => ({
      teks,
      isBenar: idx === soal.jawabanBenar,
    }));

    for (let i = opsiDenganStatus.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opsiDenganStatus[i], opsiDenganStatus[j]] = [opsiDenganStatus[j], opsiDenganStatus[i]];
    }

    return {
      ...soal,
      opsi: opsiDenganStatus.map((o) => o.teks),
      jawabanBenar: opsiDenganStatus.findIndex((o) => o.isBenar),
    };
  });
}

export default function InduksiInteractive({ riwayat }: { riwayat: any }) {
  const [step, setStep] = useState<'materi' | 'kuis' | 'hasil'>('materi');
  const [activeModul, setActiveModul] = useState<string>('profil');

  // State Paket 40 Soal CAT
  const [soalUjian, setSoalUjian] = useState<SoalInduksi[]>(() =>
    buatPaketSoalAcak(BANK_SOAL_INDUKSI, JUMLAH_SOAL_UJIAN)
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [jawaban, setJawaban] = useState<Record<number, number>>({});
  const [raguRagu, setRaguRagu] = useState<Record<number, boolean>>({});
  const [sisaWaktu, setSisaWaktu] = useState<number>(DURASI_TES_DETIK);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  // State Hasil
  const [skorAkhir, setSkorAkhir] = useState<number | null>(null);
  const [jumlahBenar, setJumlahBenar] = useState<number>(0);
  const [alasanSelesai, setAlasanSelesai] = useState<'manual' | 'timeout'>('manual');
  const [isPending, startTransition] = useTransition();

  const sudahSubmitRef = useRef(false);

  const totalSoal = soalUjian.length;
  const soalAktif = soalUjian[currentIdx];
  const modulTerpilih = MODUL_PDF.find((m) => m.id === activeModul) || MODUL_PDF[0];

  const jumlahTerjawab = Object.keys(jawaban).length;
  const jumlahBelumDijawab = totalSoal - jumlahTerjawab;
  const jumlahRagu = Object.values(raguRagu).filter(Boolean).length;

  const formatWaktu = (detik: number) => {
    const jam = Math.floor(detik / 3600);
    const menit = Math.floor((detik % 3600) / 60);
    const sisaDetik = detik % 60;
    return `${String(jam).padStart(2, '0')}:${String(menit).padStart(2, '0')}:${String(sisaDetik).padStart(2, '0')}`;
  };

  const submitJawaban = (isAutoTimeout = false) => {
    if (sudahSubmitRef.current) return;

    if (!isAutoTimeout) {
      const pesan =
        jumlahBelumDijawab > 0
          ? `Perhatian: Masih ada ${jumlahBelumDijawab} soal yang BELUM DIJAWAB.\nApakah Anda yakin ingin mengakhiri ujian dan mengirim jawaban sekarang?`
          : `Semua ${totalSoal} soal telah dijawab. Akhiri ujian dan lihat hasil evaluasi sekarang?`;
      if (!window.confirm(pesan)) return;
    }

    sudahSubmitRef.current = true;

    let benar = 0;
    soalUjian.forEach((item, idx) => {
      if (jawaban[idx] === item.jawabanBenar) benar++;
    });

    const skor = Math.round((benar / totalSoal) * 100);
    const isLulus = skor >= 80;

    setJumlahBenar(benar);
    setSkorAkhir(skor);
    setAlasanSelesai(isAutoTimeout ? 'timeout' : 'manual');
    setMobileDrawerOpen(false);
    setStep('hasil');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    startTransition(async () => {
      await saveHasilInduksi(skor, isLulus);
    });
  };

  useEffect(() => {
    if (step !== 'kuis') return;

    const interval = setInterval(() => {
      setSisaWaktu((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          submitJawaban(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, jawaban, soalUjian]);

  const mulaiKuis = () => {
    sudahSubmitRef.current = false;
    setSoalUjian(buatPaketSoalAcak(BANK_SOAL_INDUKSI, JUMLAH_SOAL_UJIAN));
    setCurrentIdx(0);
    setJawaban({});
    setRaguRagu({});
    setImgErrors({});
    setSisaWaktu(DURASI_TES_DETIK);
    setStep('kuis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePilihJawaban = (idxSoal: number, idxOpsi: number) => {
    setJawaban((prev) => ({ ...prev, [idxSoal]: idxOpsi }));
  };

  const toggleRaguRagu = (idxSoal: number) => {
    setRaguRagu((prev) => ({ ...prev, [idxSoal]: !prev[idxSoal] }));
  };

  const getNomorStyle = (idx: number) => {
    const isCurrent = idx === currentIdx;
    const isAnswered = jawaban[idx] !== undefined;
    const isFlagged = raguRagu[idx];

    if (isCurrent) {
      return 'bg-blue-600 text-white border-blue-400 ring-2 ring-blue-500/50 font-black scale-105';
    }
    if (isFlagged) {
      return 'bg-amber-500 text-slate-950 border-amber-400 font-bold';
    }
    if (isAnswered) {
      return 'bg-emerald-600 text-white border-emerald-500 font-bold';
    }
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold';
  };

  const isWaktuKritis = sisaWaktu <= 300; // <= 5 menit

  return (
    <div className="transition-colors duration-300">
      {step !== 'kuis' && (
        <Link
          href="/layanan"
          className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block"
        >
          &larr; Kembali ke Layanan
        </Link>
      )}

      {/* HEADER STATUS SERTIFIKASI */}
      {riwayat && step === 'materi' && (
        <div
          className={`p-4 rounded-2xl mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
            riwayat.status_lulus
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800'
          }`}
        >
          <div>
            <h3
              className={`font-bold ${
                riwayat.status_lulus ? 'text-emerald-800 dark:text-emerald-400' : 'text-red-800 dark:text-red-400'
              }`}
            >
              Status K3: {riwayat.status_lulus ? '✅ Lulus Tersertifikasi' : '❌ Belum Memenuhi Syarat'}
            </h3>
            <p className="text-xs mt-1 text-slate-600 dark:text-slate-400">
              Nilai tes terakhir: <strong className="dark:text-slate-200">{riwayat.skor_tes}</strong> (
              {new Date(riwayat.waktu_tes).toLocaleDateString('id-ID')})
            </p>
          </div>
          {riwayat.status_lulus && (
            <span className="text-[11px] font-bold px-3 py-1.5 bg-white dark:bg-slate-900 rounded-lg text-emerald-600 dark:text-emerald-400 shadow-sm w-fit">
              Anda sudah dapat melakukan riset.
            </span>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 1: MATERI PDF GOOGLE DRIVE                                           */}
      {/* ========================================================================= */}
      {step === 'materi' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 mb-2">
            Modul Pengenalan, Tata Tertib & K3 Laboratorium
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
            Pelajari ketiga dokumen panduan resmi Laboratorium Pangan Gunungkidul (LPG) BRIN di bawah ini sebelum
            memulai ujian Computer Assisted Test (CAT) berisi {JUMLAH_SOAL_UJIAN} soal acak.
          </p>

          <div className="mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {MODUL_PDF.map((modul) => {
                const isActive = modul.id === activeModul;
                return (
                  <button
                    key={modul.id}
                    type="button"
                    onClick={() => setActiveModul(modul.id)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500 ring-1 ring-blue-500'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <p
                      className={`text-xs font-black ${
                        isActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {modul.judul}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{modul.subjudul}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  📄 Pratinjau Dokumen: {modulTerpilih.judul}
                </span>
                <a
                  href={modulTerpilih.driveViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Buka Layar Penuh ↗
                </a>
              </div>
              <iframe
                src={modulTerpilih.drivePreviewUrl}
                className="w-full h-[460px] sm:h-[560px] border-0"
                allow="autoplay"
                title={modulTerpilih.judul}
              />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 bg-blue-50/60 dark:bg-blue-950/30 p-6 rounded-2xl flex flex-col items-center text-center">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-2">
              Siap Mengikuti Tes Induksi Berbasis Komputer (CAT)?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 max-w-lg">
              Jumlah soal: <strong>{JUMLAH_SOAL_UJIAN} Pilihan Ganda Acak</strong> • Durasi: <strong>40 Menit</strong>{' '}
              (otomatis terkirim saat waktu habis) • Ambang Batas Kelulusan: <strong>80 (minimal 32 benar)</strong>.
            </p>
            <button
              onClick={mulaiKuis}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3.5 rounded-xl transition-all shadow-md"
            >
              Mulai Ujian CAT Sekarang
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: TAMPILAN CAT PROFESIONAL (GRID 5x8 DI PC + DRAWER DI MOBILE)      */}
      {/* ========================================================================= */}
      {step === 'kuis' && soalAktif && (
        <div className="pb-28 lg:pb-6">
          {/* TOP BAR STATUS CAT */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 mb-5 shadow-sm flex items-center justify-between gap-3 sticky top-16 z-30">
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-xs items-center justify-center">
                CAT
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                  Ujian Induksi Keselamatan & Tata Tertib Lab
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                  Laboratorium Pangan Gunungkidul — PRTPP BRIN
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div
                className={`px-3 sm:px-4 py-1.5 rounded-xl border flex items-center gap-2 ${
                  isWaktuKritis
                    ? 'bg-red-600 text-white border-red-500 animate-pulse'
                    : 'bg-slate-900 dark:bg-slate-950 text-amber-400 border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 hidden md:inline">
                  Sisa Waktu
                </span>
                <span className="font-mono text-sm sm:text-base font-black tracking-wider">
                  {formatWaktu(sisaWaktu)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <span>Nomor</span>
                <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                  {jumlahTerjawab}/{totalSoal}
                </span>
              </button>
            </div>
          </div>

          {/* GRID UTAMA 12 KOLOM: KIRI SOAL (8 KOLOM), KANAN NAVIGASI 5x8 (4 KOLOM) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* KOLOM KIRI (8/12): LEMBAR SOAL & PILIHAN JAWABAN */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-7 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                    Soal No. {currentIdx + 1}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                    {soalAktif.kategori}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  dari {totalSoal} soal
                </span>
              </div>

              <div className="p-5 sm:p-7">
                <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 leading-relaxed mb-6">
                  {soalAktif.soal}
                </p>

                {soalAktif.gambar && !imgErrors[currentIdx] && (
                  <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center">
                    <img
                      src={soalAktif.gambar}
                      alt={soalAktif.keteranganGambar || `Ilustrasi soal ${currentIdx + 1}`}
                      onError={() => setImgErrors((prev) => ({ ...prev, [currentIdx]: true }))}
                      className="max-h-64 sm:max-h-72 w-auto object-contain rounded-lg"
                    />
                    {soalAktif.keteranganGambar && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 italic text-center">
                        {soalAktif.keteranganGambar}
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  {soalAktif.opsi.map((opsiText, oIdx) => {
                    const huruf = String.fromCharCode(65 + oIdx);
                    const terpilih = jawaban[currentIdx] === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => handlePilihJawaban(currentIdx, oIdx)}
                        className={`w-full text-left flex items-start gap-3.5 p-3.5 sm:p-4 rounded-xl border transition-all ${
                          terpilih
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-1 ring-blue-500'
                            : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            terpilih
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {huruf}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                          {opsiText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Navigasi Bawah Kartu Soal (Desktop) */}
              <div className="hidden lg:flex px-7 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                  disabled={currentIdx === 0}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  &larr; Sebelumnya
                </button>

                <button
                  type="button"
                  onClick={() => toggleRaguRagu(currentIdx)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                    raguRagu[currentIdx]
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {raguRagu[currentIdx] ? '🚩 Ragu-ragu (Aktif)' : '🏳️ Ragu-ragu'}
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentIdx((prev) => Math.min(totalSoal - 1, prev + 1))}
                  disabled={currentIdx === totalSoal - 1}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-40"
                >
                  Simpan & Lanjutkan &rarr;
                </button>
              </div>
            </div>

            {/* KOLOM KANAN (4/12): PANEL NAVIGASI NOMOR CAT 5x8 (KHUSUS DESKTOP lg:) */}
            <aside className="hidden lg:block lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm sticky top-36">
              <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{jumlahTerjawab}</p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Dijawab</p>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                  <p className="text-lg font-black text-amber-600 dark:text-amber-400">{jumlahRagu}</p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Ragu</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <p className="text-lg font-black text-slate-700 dark:text-slate-200">{jumlahBelumDijawab}</p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Kosong</p>
                </div>
              </div>

              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2.5">
                Navigasi Nomor Soal (1 - {totalSoal})
              </p>

              {/* Matriks 5 Kolom x 8 Baris (40 Soal) */}
              <div className="grid grid-cols-5 gap-2">
                {soalUjian.map((s, idx) => (
                  <button
                    key={`${s.id}-${idx}`}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg border text-xs transition-all flex items-center justify-center ${getNomorStyle(
                      idx
                    )}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <i className="w-2.5 h-2.5 rounded bg-blue-600 inline-block" /> Aktif
                </span>
                <span className="flex items-center gap-1">
                  <i className="w-2.5 h-2.5 rounded bg-emerald-600 inline-block" /> Dijawab
                </span>
                <span className="flex items-center gap-1">
                  <i className="w-2.5 h-2.5 rounded bg-amber-500 inline-block" /> Ragu
                </span>
                <span className="flex items-center gap-1">
                  <i className="w-2.5 h-2.5 rounded bg-slate-300 dark:bg-slate-700 inline-block" /> Kosong
                </span>
              </div>

              <button
                type="button"
                onClick={() => submitJawaban(false)}
                disabled={isPending}
                className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs transition-all shadow-sm disabled:opacity-50"
              >
                {isPending ? 'Menyimpan Nilai...' : 'Selesai Ujian & Kirim Jawaban'}
              </button>
            </aside>
          </div>

          {/* ACTION BAR BAWAH KHUSUS MOBILE (< lg) — DIBERI PADDING KANAN-KIRI AGAR AMAN DARI FLOATING ICON */}
          <div className="lg:hidden mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-sm">
            <button
              type="button"
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
            >
              &larr; Prev
            </button>

            <button
              type="button"
              onClick={() => toggleRaguRagu(currentIdx)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border ${
                raguRagu[currentIdx]
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
              }`}
            >
              {raguRagu[currentIdx] ? '🚩 Ragu' : '🏳️ Ragu'}
            </button>

            {currentIdx < totalSoal - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((prev) => Math.min(totalSoal - 1, prev + 1))}
                className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                Next &rarr;
              </button>
            ) : (
              <button
                type="button"
                onClick={() => submitJawaban(false)}
                disabled={isPending}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Kirim ✓
              </button>
            )}
          </div>

          {/* MODAL / DRAWER MATRIKS NOMOR KHUSUS MOBILE */}
          {mobileDrawerOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                      Navigasi Nomor Soal (1 - {totalSoal})
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dijawab: {jumlahTerjawab} • Ragu: {jumlahRagu} • Kosong: {jumlahBelumDijawab}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {soalUjian.map((s, idx) => (
                    <button
                      key={`${s.id}-${idx}`}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setMobileDrawerOpen(false);
                      }}
                      className={`h-9 rounded-xl border text-xs transition-all flex items-center justify-center ${getNomorStyle(
                        idx
                      )}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => submitJawaban(false)}
                  disabled={isPending}
                  className="w-full mt-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs shadow-md"
                >
                  {isPending ? 'Menyimpan Nilai...' : 'Selesai Ujian & Kirim Jawaban'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 3: HASIL EVALUASI                                                    */}
      {/* ========================================================================= */}
      {step === 'hasil' && skorAkhir !== null && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-sm text-center max-w-2xl mx-auto">
          {alasanSelesai === 'timeout' && (
            <div className="mb-5 inline-block px-4 py-1.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-xs font-bold">
              ⏰ Waktu pengerjaan 40 menit telah habis — jawaban dikirim otomatis.
            </div>
          )}

          <div className="w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center text-4xl shadow-inner dark:shadow-slate-950">
            {skorAkhir >= 80 ? (
              <div className="w-full h-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                🎉
              </div>
            ) : (
              <div className="w-full h-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center">
                ⚠️
              </div>
            )}
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mb-1">
            Skor Anda: {skorAkhir}
          </h1>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-5">
            Menjawab benar {jumlahBenar} dari {totalSoal} soal
          </p>

          {skorAkhir >= 80 ? (
            <div className="max-w-md mx-auto">
              <p className="text-emerald-600 dark:text-emerald-400 font-bold text-lg mb-2">
                Selamat! Anda Lulus Induksi Lab & K3.
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
                Hasil ini telah dicatat dalam sistem administrasi PRTPP. Anda sekarang memiliki izin untuk mulai
                menggunakan fasilitas laboratorium sesuai prosedur.
              </p>
              <button
                onClick={() => {
                  window.location.href = '/dashboard';
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3.5 rounded-xl transition-all shadow-md block w-full"
              >
                Buka Dasbor Utama
              </button>
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              <p className="text-red-600 dark:text-red-400 font-bold text-lg mb-2">Anda Belum Memenuhi Syarat.</p>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
                Nilai minimum kelulusan adalah 80 (minimal benar 32 dari {totalSoal} soal). Silakan pelajari ulang
                ketiga modul PDF dengan cermat dan ikuti remidi.
              </p>
              <button
                onClick={() => {
                  setStep('materi');
                  setJawaban({});
                  setRaguRagu({});
                  setSkorAkhir(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-8 py-3.5 rounded-xl transition-all shadow-md block w-full"
              >
                Pelajari Ulang & Remidi
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}