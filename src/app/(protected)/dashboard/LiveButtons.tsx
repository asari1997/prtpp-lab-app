// src/app/(protected)/dashboard/LiveButtons.tsx
'use client';

import { useTransition, useState, useEffect } from 'react';
import { updateLiveTracking } from '../../../lib/actions/reservasi';
import LogbookModal from './LogbookModal';

// Mapping Data Koordinator / Admin berdasarkan Kata Kunci Lokasi
const DATA_KOORDINATOR_LOKASI = [
  { keywords: ['terpadu', 'lt. 1', 'lt 1', 'lantai 1'], nama: 'Dr. Suratno, S.Si, M.Sc.', whatsapp: '628158793298' },
  { keywords: ['terpadu', 'lt. 2', 'lt 2', 'lantai 2'], nama: 'drh. Ade Erma Suryani, M.Sc.', whatsapp: '6281330559398' },
  { keywords: ['gmp', 'lt. 1', 'lt 1', 'lantai 1'], nama: 'Dr. Rina Wahyuningsih', whatsapp: '6283154819123' },
  { keywords: ['gmp', 'lt. 2', 'lt 2', 'lantai 2'], nama: 'Dr. Teguh Wahyono, M.Si.', whatsapp: '6287809268855' },
  { keywords: ['in vivo', 'invivo', 'lt. 1', 'lt 1', 'lantai 1'], nama: 'Mirwan Ardiansyah Karim, ST, MT', whatsapp: '628159294900' },
  { keywords: ['in vivo', 'invivo', 'lt. 2', 'lt 2', 'lantai 2'], nama: 'Abdul Wafi, M.Si, Ph.D', whatsapp: '6281333046519' },
  { keywords: ['mikrobiologi', 'lt. 3', 'lt 3', 'lantai 3'], nama: 'Dr. Lusty Istiqomah, M. Biotech.', whatsapp: '6281314545209' }
];

const DEFAULT_ADMIN_FALLBACK = {
  nama: 'Admin Lab PRTPP',
  whatsapp: '628158793298' 
};

interface LiveButtonsProps {
  id: string;
  status: string;
  mulaiRencana: string;
  selesaiRencana: string;
  reservasiFull: any; 
  semuaJadwalHariIni?: any[]; // Tambahkan prop ini dari dashboard parent
}

export default function LiveButtons({ 
  id, 
  status, 
  mulaiRencana, 
  selesaiRencana, 
  reservasiFull,
  semuaJadwalHariIni = [] 
}: LiveButtonsProps) {
  const [isPending, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLogbook, setShowLogbook] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update setiap 1 menit
    return () => clearInterval(timer);
  }, []);

  const handleActionMulai = () => {
    startTransition(async () => {
      await updateLiveTracking(id, 'mulai');
    });
  };

  const handleSelesaiClick = () => {
    setShowLogbook(true);
  };

  // =========================================================================
  // DETEKSI PENGGUNAAN BERSAMAAN (OVERLAP) DENGAN USER LAIN
  // =========================================================================
  const getOverlappingUsers = () => {
    if (!semuaJadwalHariIni || semuaJadwalHariIni.length === 0) return [];

    const myStart = new Date(mulaiRencana).getTime();
    const myEnd = new Date(selesaiRencana).getTime();
    const myAlatId = reservasiFull?.alat_id;

    return semuaJadwalHariIni.filter((other: any) => {
      if (other.id === id) return false; // Abaikan reservasi milik sendiri
      if (other.alat_id !== myAlatId) return false; // Harus alat yang sama

      const otherStart = new Date(other.waktu_mulai_rencana).getTime();
      const otherEnd = new Date(other.waktu_selesai_rencana).getTime();

      // Cek bersirisan jam
      return myStart < otherEnd && myEnd > otherStart;
    });
  };

  const overlappingUsers = getOverlappingUsers();
  const hasOverlap = overlappingUsers.length > 0;

  // =========================================================================
  // LOGIKA GRACE PERIOD 30 MENIT & WAKTU TOLERANSI MULAI
  // =========================================================================
  const startTime = new Date(mulaiRencana);
  const approvalTime = new Date(reservasiFull?.updated_at || mulaiRencana); 

  const toleranceStartMinutes = 15;
  const toleranceEndMinutes = 30;

  const isAllowedToStart = currentTime.getTime() >= (startTime.getTime() - toleranceStartMinutes * 60000);

  const baseLimitTime = Math.max(startTime.getTime(), approvalTime.getTime());
  const limitToStart = baseLimitTime + (toleranceEndMinutes * 60000);
  const isGracePeriodExpired = currentTime.getTime() > limitToStart;

  const remainingToleranceMinutes = Math.max(0, Math.ceil((limitToStart - currentTime.getTime()) / 60000));

  // =========================================================================
  // HELPER WHATSAPP & LOKASI
  // =========================================================================
  const formatWANumber = (noHp: string | undefined | null) => {
    if (!noHp) return null;
    let cleaned = noHp.replace(/\D/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    else if (cleaned.startsWith('8')) cleaned = '62' + cleaned;
    return cleaned;
  };

  const getAdminByLokasi = (lokasiAlat: string | undefined | null) => {
    if (!lokasiAlat) return DEFAULT_ADMIN_FALLBACK;
    const lokasiLower = lokasiAlat.toLowerCase();

    const match = DATA_KOORDINATOR_LOKASI.find(item => {
      const hasGedung = item.keywords.some(kw => (kw.includes('terpadu') || kw.includes('gmp') || kw.includes('vivo') || kw.includes('mikro')) && lokasiLower.includes(kw));
      const hasLantai = item.keywords.some(kw => (kw.includes('lt') || kw.includes('lantai')) && lokasiLower.includes(kw));
      return hasGedung && hasLantai;
    });

    if (match) return { nama: match.nama, whatsapp: match.whatsapp };

    const matchGedungOnly = DATA_KOORDINATOR_LOKASI.find(item => item.keywords.some(kw => lokasiLower.includes(kw)));
    if (matchGedungOnly) return { nama: matchGedungOnly.nama, whatsapp: matchGedungOnly.whatsapp };

    return DEFAULT_ADMIN_FALLBACK;
  };

  // =========================================================================
  // RENDER STATUS MENUNGGU (UI WA)
  // =========================================================================
  const renderStatusPemantauan = () => {
    let bgColor = 'bg-slate-50 dark:bg-slate-800/40';
    let textColor = 'text-slate-500 dark:text-slate-400';
    let borderColor = 'border-slate-200 dark:border-slate-700';
    let icon = '⏳';
    let labelStatus = status; 
    let pesanTambahan = 'Sedang diproses oleh sistem.';
    let targetWA: { nama: string; noHp: string; peran: 'Host' | 'Admin' } | null = null;

    const namaAlat = reservasiFull?.katalog_alat?.nama_alat || 'Alat Laboratorium';
    const lokasiAlat = reservasiFull?.katalog_alat?.lokasi;

    if (status === 'Menunggu Persetujuan') {
      const statusHost = reservasiFull?.persetujuan_host; 
      const statusAdmin = reservasiFull?.persetujuan_admin; 

      if (statusHost === 'Menunggu') {
        labelStatus = 'Menunggu ACC Host';
        bgColor = 'bg-amber-50 dark:bg-amber-900/20';
        textColor = 'text-amber-600 dark:text-amber-400';
        borderColor = 'border-amber-200 dark:border-amber-900/50';
        pesanTambahan = 'Silakan hubungi Host Peneliti Anda untuk konfirmasi awal.';

        const waHostFormatted = formatWANumber(reservasiFull?.host?.no_hp);
        if (waHostFormatted) {
          targetWA = { nama: reservasiFull?.host?.nama_lengkap || 'Host Pembimbing', noHp: waHostFormatted, peran: 'Host' };
        }
      } 
      else if (statusAdmin === 'Menunggu') {
        labelStatus = 'Menunggu ACC Admin Lab';
        bgColor = 'bg-blue-50 dark:bg-blue-900/20';
        textColor = 'text-blue-600 dark:text-blue-400';
        borderColor = 'border-blue-200 dark:border-blue-900/50';
        pesanTambahan = `Sedang diverifikasi oleh pengelola ${lokasiAlat || 'laboratorium'}.`;

        const adminLokasi = getAdminByLokasi(lokasiAlat);
        if (adminLokasi) {
          targetWA = { nama: adminLokasi.nama, noHp: adminLokasi.whatsapp, peran: 'Admin' };
        }
      } 
      else {
        labelStatus = 'Memproses Otomatisasi';
        pesanTambahan = 'Sistem sedang memperbarui status akhir...';
      }
    } else if (status === 'Dibatalkan' || status === 'Ditolak') {
      bgColor = 'bg-rose-50 dark:bg-rose-900/20';
      textColor = 'text-rose-600 dark:text-rose-400';
      borderColor = 'border-rose-200 dark:border-rose-900/50';
      icon = '❌';
      pesanTambahan = 'Ajuan tidak dapat dilanjutkan.';
    }

    const pesanWA = encodeURIComponent(
      `Halo Bpk/Ibu ${targetWA?.nama || ''}, izin mengonfirmasi pengajuan reservasi instrumen *${namaAlat}* di ${lokasiAlat || 'Lab PRTPP BRIN'} yang saat ini berketerangan *${labelStatus}*...`
    );

    return (
      <div className={`mt-3 border ${borderColor} ${bgColor} p-3 rounded-xl transition-colors duration-300`}>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="text-sm">{icon}</span>
            <span className={`text-xs font-bold uppercase tracking-wider ${textColor}`}>{labelStatus}</span>
          </div>
          {targetWA && (
            <a
              href={`https://wa.me/${targetWA.noHp}?text=${pesanWA}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-lg shadow-xs transition-transform active:scale-95 shrink-0"
              title={`Hubungi ${targetWA.peran}: ${targetWA.nama}`}
            >
              <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
              <span>Hubungi {targetWA.peran}</span>
            </a>
          )}
        </div>
        {pesanTambahan && <p className={`text-[10px] ${textColor} opacity-80 leading-tight mt-1`}>{pesanTambahan}</p>}
      </div>
    );
  };

  return (
    <>
      {status !== 'Disetujui' && status !== 'Sedang Berjalan' && status !== 'Selesai' && renderStatusPemantauan()}

      {/* NOTIFIKASI OVERLAP / PENGGUNAAN BERSAMAAN */}
      {hasOverlap && (status === 'Disetujui' || status === 'Sedang Berjalan') && (
        <div className="mt-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl p-3 text-amber-800 dark:text-amber-300 text-[11px] leading-relaxed">
          <p>
            Alat ini juga sedang/akan digunakan bersamaan oleh:{' '}
            {overlappingUsers.map((over: any, idx: number) => {
              const namaUser = over.profiles?.nama_lengkap || 'Periset';
              const noHpFormatted = formatWANumber(over.profiles?.no_hp);
              const waLink = noHpFormatted 
                ? `https://wa.me/${noHpFormatted}?text=${encodeURIComponent(`Halo ${namaUser}, saya melihat reservasi kita bersamaan untuk alat ${reservasiFull?.katalog_alat?.nama_alat}.`)}`
                : null;

              return (
                <span key={over.id || idx}>
                  {idx > 0 && ', '}
                  {waLink ? (
                    <a 
                      href={waLink} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-extrabold text-amber-900 dark:text-amber-200 underline hover:text-amber-700"
                    >
                      {namaUser} 💬
                    </a>
                  ) : (
                    <strong className="font-extrabold">{namaUser}</strong>
                  )}
                </span>
              );
            })}
            . Harap saling berkoordinasi untuk pengaturan parameter uji/alat.
          </p>
        </div>
      )}

      {status === 'Disetujui' && (
        <div className="mt-3 space-y-2">
          {!isAllowedToStart ? (
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-[11px] font-bold py-3 px-3 rounded-xl text-center italic flex items-center justify-center gap-2 transition-colors duration-300">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <span>Tombol aktif {toleranceStartMinutes} menit sebelum jadwal</span>
            </div>
          ) : isGracePeriodExpired ? (
            <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[11px] font-bold py-2.5 rounded-xl text-center flex flex-col items-center justify-center transition-colors duration-300">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                Waktu Toleransi Mulai Berakhir
              </span>
              <span className="text-[9px] font-medium opacity-80 mt-0.5">Sesi akan otomatis dibatalkan sistem.</span>
            </div>
          ) : (
            <>
              <button 
                onClick={handleActionMulai}
                disabled={isPending}
                className="w-full bg-indigo-600 dark:bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-bold py-3 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isPending ? 'Memproses...' : '▶ Mulai Gunakan Alat'}
              </button>

              <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-xl p-2.5 text-[11px] text-indigo-800 dark:text-indigo-300 transition-colors">
                <div className="flex items-start gap-2">
                  <span className="text-xs">💡</span>
                  <div className="space-y-0.5">
                    <p className="font-bold leading-tight">
                      Klik <strong className="font-extrabold text-indigo-900 dark:text-indigo-200">"Mulai Gunakan Alat"</strong> saat Anda tiba di laboratorium.
                    </p>
                    <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                      ⏳ Sisa waktu toleransi presensi: <strong className="font-bold text-amber-600 dark:text-amber-400">{remainingToleranceMinutes} menit</strong> lagi.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {status === 'Sedang Berjalan' && (
        <div className="mt-3 space-y-2">
          <button 
            onClick={handleSelesaiClick}
            disabled={isPending}
            className="w-full bg-emerald-600 dark:bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white text-sm font-bold py-3 rounded-xl transition-all flex justify-center items-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50 animate-pulse hover:animate-none cursor-pointer"
          >
            Selesai & Isi Logbook
          </button>

          <div className="bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50 rounded-xl p-2.5 text-[11px] text-emerald-800 dark:text-emerald-300 transition-colors">
            <div className="flex items-start gap-2">
              <span className="text-xs">📝</span>
              <p className="leading-tight">
                Pastikan Anda juga mencatat penggunaan pada <strong className="font-extrabold text-emerald-900 dark:text-emerald-200">logbook fisik</strong> di samping alat dan menjaga kebersihan area pengujian.
              </p>
            </div>
          </div>
        </div>
      )}

      {showLogbook && (
        <LogbookModal 
          reservasi={reservasiFull} 
          onClose={() => setShowLogbook(false)} 
        />
      )}
    </>
  );
}