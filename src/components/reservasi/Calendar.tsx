'use client';

import { useState } from 'react';
import Link from 'next/link';

interface CalendarProps {
  alatId: string;
  statusAlat: string;
  isLoggedIn: boolean;
  allReservations: any[];
}

export default function Calendar({ alatId, statusAlat, isLoggedIn, allReservations = [] }: CalendarProps) {
  const today = new Date();
  
  // Mengubah month dan year menjadi state agar bisa dinavigasi
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  const currentMonth = viewDate.getMonth();
  const currentYear = viewDate.getFullYear();
  
  // Perhitungan kalender berdasarkan viewDate
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  // Navigasi Bulan
  const changeMonth = (offset: number) => {
    const newDate = new Date(currentYear, currentMonth + offset, 1);
    // Opsional: Batasi agar tidak bisa navigasi ke bulan yang sudah lewat dari bulan sekarang
    if (newDate < new Date(today.getFullYear(), today.getMonth(), 1)) return;
    setViewDate(newDate);
  };

  const dailySchedules = allReservations.filter((res: any) => {
    if (!selectedDate) return false;
    const resDate = new Date(res.waktu_mulai_rencana);
    return resDate.toDateString() === selectedDate.toDateString();
  }).sort((a: any, b: any) => new Date(a.waktu_mulai_rencana).getTime() - new Date(b.waktu_mulai_rencana).getTime());

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentYear, currentMonth, day);
    if (clickedDate < new Date(new Date().setHours(0,0,0,0))) return;
    setSelectedDate(clickedDate);
  };

  return (
    <div className="space-y-6 transition-colors duration-300">
      {/* Header Kalender dengan Navigasi Panah */}
      <div className="flex justify-between items-center px-1">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => changeMonth(-1)}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors disabled:opacity-20"
            disabled={currentMonth === today.getMonth() && currentYear === today.getFullYear()}
            title="Bulan Sebelumnya"
          >
            <svg className="w-5 h-5 text-slate-600 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
          </button>
          
          <span className="font-black text-slate-700 dark:text-slate-200 min-w-[120px] text-center transition-colors">
            {monthNames[currentMonth]} {currentYear}
          </span>

          <button 
            onClick={() => changeMonth(1)}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            title="Bulan Berikutnya"
          >
            <svg className="w-5 h-5 text-slate-600 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
          </button>
        </div>

        <div className="hidden sm:flex gap-3 items-center text-[10px] font-bold text-slate-400 dark:text-slate-500 transition-colors">
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-600"></div> Kosong</div>
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-600"></div> Terisi</div>
        </div>
      </div>

      {/* Grid Kalender */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {['M', 'S', 'S', 'R', 'K', 'J', 'S'].map((d, i) => (
          <div key={i} className="text-[10px] font-black text-slate-400 dark:text-slate-500 py-2 transition-colors">{d}</div>
        ))}
        {blanks.map(b => <div key={`b-${b}`} />)}
        
        {days.map(d => {
          const dateObj = new Date(currentYear, currentMonth, d);
          const isPast = dateObj < new Date(new Date().setHours(0,0,0,0));
          const dateStr = dateObj.toDateString();
          
          const hasBookings = allReservations.some((r: any) => new Date(r.waktu_mulai_rencana).toDateString() === dateStr);
          const isSelected = selectedDate?.toDateString() === dateStr;
          
          let buttonClasses = "aspect-square flex flex-col items-center justify-center text-xs font-bold rounded-xl transition-all duration-300 relative ";

          if (isSelected) {
            buttonClasses += "bg-blue-600 dark:bg-blue-500 text-white shadow-lg scale-110 z-10";
          } else if (isPast) {
            buttonClasses += "bg-slate-50 dark:bg-slate-900/40 text-slate-200 dark:text-slate-700 cursor-not-allowed opacity-50";
          } else if (statusAlat !== 'Tersedia') {
            buttonClasses += "opacity-50 grayscale cursor-not-allowed dark:text-slate-600";
          } else if (hasBookings) {
            buttonClasses += "bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-amber-900/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700";
          } else {
            buttonClasses += "bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400";
          }
          
          return (
            <button
              key={d}
              onClick={() => !isPast && handleDateClick(d)}
              disabled={isPast || statusAlat !== 'Tersedia'}
              className={buttonClasses}
            >
              <span>{d}</span>
              {hasBookings && !isPast && (
                <div className="absolute bottom-1.5 w-1.5 h-1.5 bg-amber-500 dark:bg-amber-600 rounded-full transition-colors"></div>
              )}
            </button>
          );
        })}
      </div>

      {/* Detail Jadwal Harian */}
      {selectedDate && (
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 transition-colors duration-300">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
              Jadwal: {selectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}
            </h4>
            <button onClick={() => setSelectedDate(null)} className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors">Tutup</button>
          </div>
          
          {dailySchedules.length > 0 ? (
            <div className="space-y-2 mb-4">
              {dailySchedules.map((res: any) => {
                const start = new Date(res.waktu_mulai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                const end = new Date(res.waktu_selesai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                return (
                  <div key={res.id} className="flex justify-between items-center bg-white dark:bg-slate-800 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm transition-colors duration-300">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors">{start} - {end}</span>
                    <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider transition-colors ${
                      res.status_reservasi === 'Disetujui' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                    }`}>
                      {res.status_reservasi}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 italic mb-4 bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700 text-center transition-colors duration-300">
              Belum ada reservasi. Semua jam tersedia.
            </p>
          )}

          {isLoggedIn ? (
            <Link 
              href={`/reservasi/buat?alatId=${alatId}&date=${selectedDate.toISOString()}`}
              className="block w-full bg-blue-600 dark:bg-blue-600 text-white text-center font-black py-3.5 rounded-xl text-sm shadow-md shadow-blue-200 dark:shadow-none hover:bg-blue-700 dark:hover:bg-blue-500 hover:shadow-lg transition-all"
            >
              Pesan Slot Jam
            </Link>
          ) : (
            <Link href={`/login?callback=/katalog/${alatId}`} className="block text-center text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors">
              Masuk untuk memesan
            </Link>
          )}
        </div>
      )}
    </div>
  );
}