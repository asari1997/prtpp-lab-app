// src/app/jadwal/JadwalViewClient.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import TombolWA from './TombolWA';
import Link from 'next/link';

export default function JadwalViewClient({ 
  groupedJadwal, 
  showWA 
}: { 
  groupedJadwal: any; 
  showWA: boolean;
}) {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  
  // State untuk Navigasi Kalender
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // State untuk Modal Popup
  const [selectedModal, setSelectedModal] = useState<{ dateStr: string, items: any[] } | null>(null);

  // Mencegah error hidrasi (hydration error) terkait Date di Next.js
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const formatJam = (iso: string) => {
    return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  // =======================================================================
  // LOGIKA KALENDER
  // =======================================================================
  
  // 1. Ekstrak dan kelaskan ulang semua jadwal ke format YYYY-MM-DD
  const scheduleMap = useMemo(() => {
    const map: Record<string, any[]> = {};
    const allSchedules = Object.values(groupedJadwal).flat();
    
    allSchedules.forEach((item: any) => {
      const d = new Date(item.waktu_mulai_rencana);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    return map;
  }, [groupedJadwal]);

  // 2. Fungsi Pindah Bulan
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const goToToday = () => setCurrentDate(new Date());

  // 3. Menghitung Hari dalam Kalender Bulan Ini
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const startDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay(); // 0 = Minggu
  
  const calendarCells = [];
  // Tambahkan kotak kosong untuk hari sebelum tanggal 1
  for (let i = 0; i < startDayOfMonth; i++) {
    calendarCells.push(null);
  }
  // Tambahkan kotak tanggal aktual
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
  }

  const hariIni = new Date();
  const isToday = (d: Date | null) => {
    if (!d) return false;
    return d.getDate() === hariIni.getDate() && 
           d.getMonth() === hariIni.getMonth() && 
           d.getFullYear() === hariIni.getFullYear();
  };

  const getDayKey = (d: Date) => {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // =======================================================================
  // KOMPONEN ITEM JADWAL (Digunakan di List Mode & Dalam Modal)
  // =======================================================================
  const RenderJadwalItem = ({ item }: { item: any }) => (
    <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-300">
      <div className="flex items-start gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-4 py-2 rounded-xl text-center min-w-[120px] border border-blue-100 dark:border-blue-900/50 transition-colors">
          <p className="text-sm font-extrabold">{formatJam(item.waktu_mulai_rencana)}</p>
          <p className="text-xs font-medium text-blue-500 dark:text-blue-300/80 mt-0.5">s/d {formatJam(item.waktu_selesai_rencana)}</p>
        </div>
        
        <div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 transition-colors">{item.katalog_alat?.nama_alat}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-1 transition-colors">📍 {item.katalog_alat?.lokasi}</p>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md transition-colors">
              👤 {item.profiles?.nama_lengkap}
            </span>
            {showWA && <TombolWA noHp={item.profiles?.no_hp} nama={item.profiles?.nama_lengkap} />}
          </div>
        </div>
      </div>

      <div className="mt-2 md:mt-0">
        <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold border inline-block transition-colors ${
          item.status_reservasi === 'Sedang Berjalan' 
            ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50 animate-pulse' 
            : 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50'
        }`}>
          {item.status_reservasi}
        </span>
      </div>
    </div>
  );

  if (!isMounted) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Jadwal Instrumen</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">
              Pantau ketersediaan alat laboratorium PRTPP secara real-time.
            </p>
          </div>
          <Link 
            href="/" 
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white px-6 py-3 rounded-full font-bold text-sm shadow-md transition-all duration-300"
          >
            + Buat Reservasi Baru
          </Link>
        </div>

        {/* Toggle Tampilan */}
        <div className="flex gap-2 mb-6 bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl w-max">
          <button 
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path></svg>
            List
          </button>
          <button 
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            Kalender
          </button>
        </div>

        {/* ================================================================= */}
        {/* MODE LIST (Tampilan Klasik) */}
        {/* ================================================================= */}
        {viewMode === 'list' && (
          Object.keys(groupedJadwal).length > 0 ? (
            <div className="space-y-8 animate-in fade-in duration-300">
              {Object.keys(groupedJadwal).map((tanggal) => (
                <div key={tanggal} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
                  <div className="bg-slate-100/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 px-6 py-4 transition-colors">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{tanggal}</h2>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 transition-colors">
                    {groupedJadwal[tanggal].map((item: any) => (
                      <RenderJadwalItem key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 transition-colors">Belum Ada Jadwal</h3>
              <p className="text-slate-500 dark:text-slate-400 transition-colors">Tidak ada jadwal penggunaan instrumen untuk hari ini dan seterusnya.</p>
            </div>
          )
        )}

        {/* ================================================================= */}
        {/* MODE GRID (Gaya Google Calendar) */}
        {/* ================================================================= */}
        {viewMode === 'grid' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-in fade-in duration-300">
            
            {/* Header Kalender */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 capitalize">
                  {currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                </h2>
                <button onClick={goToToday} className="hidden sm:block text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  Hari Ini
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={prevMonth} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <svg className="w-5 h-5 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                </button>
                <button onClick={nextMonth} className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <svg className="w-5 h-5 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                </button>
              </div>
            </div>

            {/* Nama Hari (Senin - Minggu) */}
            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-800/30 text-center text-xs font-bold text-slate-500 dark:text-slate-400 py-3 uppercase tracking-wider">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(hari => (
                <div key={hari}>{hari}</div>
              ))}
            </div>

            {/* Grid Tanggal */}
            <div className="grid grid-cols-7 bg-slate-200 dark:bg-slate-800 gap-[1px]">
              {calendarCells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="bg-slate-50 dark:bg-slate-900/50 min-h-[100px] md:min-h-[140px]" />;
                
                const dayKey = getDayKey(day);
                const daySchedules = scheduleMap[dayKey] || [];
                const cekToday = isToday(day);

                return (
                  <button 
                    key={dayKey} 
                    disabled={daySchedules.length === 0}
                    onClick={() => setSelectedModal({ 
                      dateStr: day.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 
                      items: daySchedules 
                    })}
                    className={`bg-white dark:bg-slate-900 min-h-[100px] md:min-h-[140px] p-2 flex flex-col items-start transition-colors relative group ${daySchedules.length > 0 ? 'hover:bg-blue-50/50 dark:hover:bg-blue-900/10 cursor-pointer' : 'cursor-default'}`}
                  >
                    {/* Lingkaran Tanggal (Biru jika Hari Ini) */}
                    <div className="w-full flex justify-center sm:justify-start mb-2">
                      <span className={`w-7 h-7 flex items-center justify-center text-sm font-bold rounded-full ${cekToday ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                        {day.getDate()}
                      </span>
                    </div>

                    {/* Tumpukan Jadwal (Chips) */}
                    <div className="w-full flex flex-col gap-1 overflow-hidden h-full">
                      {daySchedules.slice(0, 3).map((sch: any) => (
                        <div key={sch.id} className="w-full text-left truncate px-1.5 py-1 bg-blue-100/70 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 text-[9px] md:text-[10px] font-bold rounded group-hover:bg-blue-200 dark:group-hover:bg-blue-900/60 transition-colors">
                          <span className="hidden md:inline font-black mr-1">{formatJam(sch.waktu_mulai_rencana)}</span>
                          {sch.katalog_alat?.nama_alat}
                        </div>
                      ))}
                      {daySchedules.length > 3 && (
                        <div className="w-full text-left px-1.5 py-0.5 text-slate-500 dark:text-slate-400 text-[10px] font-bold">
                          +{daySchedules.length - 3} lagi
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* ================================================================= */}
      {/* MODAL POPUP JADWAL DETAIL (Muncul Saat Sel Kalender Diklik) */}
      {/* ================================================================= */}
      {selectedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
            
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-3">
                <span className="w-2.5 h-6 bg-blue-500 rounded-full"></span>
                {selectedModal.dateStr}
              </h2>
              <button onClick={() => setSelectedModal(null)} className="text-slate-400 hover:text-rose-500 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/30 border border-slate-200 dark:border-slate-700 p-2 rounded-xl transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            
            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {selectedModal.items.map((item: any) => (
                <RenderJadwalItem key={item.id} item={item} />
              ))}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-right">
              <button onClick={() => setSelectedModal(null)} className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors">
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}