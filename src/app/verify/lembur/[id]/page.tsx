// src/app/verify/lembur/[id]/page.tsx
'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';

interface VerifikasiLemburData {
  id: string;
  judul_penelitian: string;
  tanggal_lembur: string;
  waktu_mulai: string;
  waktu_selesai: string;
  tujuan_lembur: string;
  status_pengajuan: string;
  nomor_surat?: string;
  created_at: string;
  daftar_lab: any;
  daftar_mahasiswa: any;
  daftar_pendamping: any;
  profiles: {
    nama_lengkap: string;
    nip?: string;
    nim_nik?: string;
    instansi?: string;
    asal_kelris?: string;
    no_hp?: string;
    tipe_user?: string;
  };
}

export default function VerifyLemburPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [data, setData] = useState<VerifikasiLemburData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function verifyData() {
      try {
        const res = await fetch(`/api/verify/lembur/${resolvedParams.id}`);
        const json = await res.json();

        if (json.success) {
          setData(json.data);
        } else {
          setErrorMsg(json.message || 'Dokumen tidak valid.');
        }
      } catch (err) {
        console.error('Error verifikasi:', err);
        setErrorMsg('Gagal terhubung ke server verifikasi.');
      } finally {
        setIsLoading(false);
      }
    }

    verifyData();
  }, [resolvedParams.id]);

  // Safe JSON Parsing Helper
  const parseArray = (dataVal: any) => {
    if (!dataVal) return [];
    if (Array.isArray(dataVal)) return dataVal;
    try {
      return JSON.parse(dataVal);
    } catch {
      return [];
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold animate-pulse">
          Memverifikasi Keabsahan Dokumen F-BRIN-02-02...
        </p>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex justify-center items-center p-4">
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-3xl p-8 max-w-md w-full text-center shadow-xl">
          <div className="w-16 h-16 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mx-auto text-3xl mb-4">
            ⚠️
          </div>
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-2">Dokumen Tidak Valid</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-6 leading-relaxed">
            {errorMsg || 'Surat Izin Lembur ini tidak terdaftar atau telah dihapus dari sistem portal PRTPP BRIN.'}
          </p>
          <Link
            href="/"
            className="inline-block bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-xl transition shadow-md"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const isValid = data.status_pengajuan === 'Disetujui';
  const labs = parseArray(data.daftar_lab);
  const mahasiswa = parseArray(data.daftar_mahasiswa);
  const pendamping = parseArray(data.daftar_pendamping);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4 flex justify-center items-start">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all">
        
        {/* Aksen Status Validasi */}
        <div className={`absolute top-0 left-0 right-0 h-3 ${isValid ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>

        {/* HEADER BRANDING */}
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-5 mb-6">
          <img
            src="https://i.ibb.co.com/9HXZwHbz/brin-191x256.png"
            alt="Logo BRIN"
            className="w-10 h-auto"
          />
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Portal Keamanan & Layanan Lab
            </span>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              Pusat Riset Teknologi dan Proses Pangan (PRTPP) BRIN
            </h2>
          </div>
        </div>

        {/* BADGE STATUS DOKUMEN */}
        <div className="text-center mb-6">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wide border mb-2 ${
            isValid 
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' 
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
          }`}>
            <span>{isValid ? 'VERIFIKASI RESMI DITERIMA ✅' : 'STATUS: MENUNGGU / PROSES ⏳'}</span>
          </div>
          <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Form Izin Lembur Fasilitas Lab (F-BRIN-02-02)
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            No. Surat: {data.nomor_surat || 'REG-LEMBUR-PRTPP'}
          </p>
        </div>

        {/* RINCIAN PEMOHON */}
        <div className="space-y-4 text-xs">
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-extrabold text-slate-700 dark:text-slate-300 text-xs border-b border-slate-200 dark:border-slate-700 pb-1.5 uppercase tracking-wide">
              1. Sivitas / Pembimbing Pemohon
            </h3>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Nama Lengkap</span>
              <span className="col-span-2 font-bold text-slate-800 dark:text-slate-100">{data.profiles?.nama_lengkap}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">NIP / Identitas</span>
              <span className="col-span-2 text-slate-700 dark:text-slate-300">{data.profiles?.nip || data.profiles?.nim_nik || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Satuan Kerja</span>
              <span className="col-span-2 text-slate-700 dark:text-slate-300">{data.profiles?.asal_kelris || data.profiles?.instansi || 'PRTPP BRIN'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Judul Riset</span>
              <span className="col-span-2 font-semibold text-indigo-600 dark:text-indigo-400">{data.judul_penelitian || '-'}</span>
            </div>
          </div>

          {/* JADWAL DAN LOKASI */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="font-extrabold text-slate-700 dark:text-slate-300 text-xs border-b border-slate-200 dark:border-slate-700 pb-1.5 uppercase tracking-wide">
              2. Jadwal & Laboratorium Target
            </h3>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Hari / Tanggal</span>
              <span className="col-span-2 font-bold text-slate-800 dark:text-slate-100">
                {new Date(data.tanggal_lembur).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Pukul Pelaksanaan</span>
              <span className="col-span-2 font-bold text-amber-600 dark:text-amber-400">
                {data.waktu_mulai?.slice(0, 5)} - {data.waktu_selesai?.slice(0, 5)} WIB
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-slate-400 font-semibold">Laboratorium</span>
              <div className="col-span-2">
                <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300 font-medium">
                  {labs.length > 0 ? (
                    labs.map((lab: string, idx: number) => <li key={idx}>{lab}</li>)
                  ) : (
                    <li>Laboratorium PRTPP</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* TIM & PENDAMPING */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-[11px] uppercase">
                Mahasiswa Mengikuti:
              </h4>
              {mahasiswa.length > 0 ? (
                mahasiswa.map((m: any, idx: number) => (
                  <p key={idx} className="text-[11px] text-slate-600 dark:text-slate-300">• <strong>{m.nama}</strong> ({m.nim})</p>
                ))
              ) : (
                <p className="italic text-slate-400 text-[11px]">Tidak ada mahasiswa</p>
              )}
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-[11px] uppercase">
                Pendamping Lab:
              </h4>
              {pendamping.length > 0 ? (
                pendamping.map((p: any, idx: number) => (
                  <p key={idx} className="text-[11px] text-slate-600 dark:text-slate-300">• <strong>{p.nama}</strong> ({p.nip})</p>
                ))
              ) : (
                <p className="italic text-slate-400 text-[11px]">Pendampingan Mandiri oleh Sivitas BRIN</p>
              )}
            </div>
          </div>

          {/* ALASAN LEMBUR */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-slate-400 font-bold block text-[10px] uppercase">Urgensi / Alasan Lembur:</span>
            <p className="italic text-slate-700 dark:text-slate-300 leading-relaxed">
              "{data.tujuan_lembur}"
            </p>
          </div>
        </div>

        {/* CATATAN PETUGAS KEAMANAN */}
        <div className="mt-6 p-3.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 text-[11px] text-indigo-900 dark:text-indigo-300 flex items-start gap-2">
          <span className="text-base">🛡️</span>
          <div>
            <strong>Instruksi Petugas Keamanan:</strong>
            <p className="mt-0.5 leading-relaxed text-indigo-800 dark:text-indigo-300/90">
              Pemeriksaan ini menyatakan bahwa dokumen lembur adalah sah terdaftar dalam sistem portal laboratorium PRTPP BRIN.
            </p>
          </div>
        </div>

        {/* FOOTER */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-[10px] text-slate-400">
          Sistem Verifikasi Digital Keamanan & Operasional Laboratorium PRTPP BRIN © {new Date().getFullYear()}
        </div>

      </div>
    </div>
  );
}