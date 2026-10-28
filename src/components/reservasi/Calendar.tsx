'use client';

import { useState } from 'react';
import Link from 'next/link';

interface CalendarProps {
  alatId: string;
  statusAlat: string;
  isLoggedIn: boolean;
  bookedDates?: string[];
  allReservations: any[];
}

export default function Calendar({ alatId, statusAlat, isLoggedIn, allReservations = [] }: CalendarProps) {
  const today = new Date();
  
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  // State untuk mengontrol Modal Pop-up Detail Reservasi
  const [selectedReservation, setSelectedReservation] = useState<any | null>(null);
  
  const currentMonth = viewDate.getMonth();
  const currentYear = viewDate.getFullYear();
  
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const changeMonth = (offset: number) => {
    const newDate = new Date(currentYear, currentMonth + offset, 1);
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
      {/* Header Kalender */}
      <div className="flex justify-between items-center px-1">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => changeMonth(-1)}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors disabled:opacity-20 cursor-pointer"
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
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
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
          
          let buttonClasses = "aspect-square flex flex-col items-center justify-center text-xs font-bold rounded-xl transition-all duration-300 relative cursor-pointer ";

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

      {/* Ringkasan Jadwal Harian Ringkas (Kembali ke versi compact) */}
      {selectedDate && (
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 transition-colors duration-300">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
              Jadwal: {selectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}
            </h4>
            <button onClick={() => setSelectedDate(null)} className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors cursor-pointer">Tutup</button>
          </div>
          
          {dailySchedules.length > 0 ? (
            <div className="space-y-2 mb-4">
              {dailySchedules.map((res: any) => {
                const start = new Date(res.waktu_mulai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                const end = new Date(res.waktu_selesai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

                return (
                  <button
                    key={res.id}
                    onClick={() => setSelectedReservation(res)}
                    className="w-full flex justify-between items-center bg-white dark:bg-slate-800 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs hover:border-blue-400 dark:hover:border-blue-500 transition-all cursor-pointer group text-left"
                    title="Klik untuk melihat detail pengujian"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {start} - {end}
                      </span>
                      <span className="text-[10px] text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">🔍</span>
                    </div>

                    <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider transition-colors ${
                      res.status_reservasi === 'Disetujui' || res.status_reservasi === 'Sedang Berjalan'
                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' 
                        : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                    }`}>
                      {res.status_reservasi}
                    </span>
                  </button>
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

      {/* MODAL POPUP DETAIL RESERVASI */}
      {selectedReservation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden p-6 space-y-4">
            
            {/* Header Modal */}
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider">
                  Detail Pengujian Alat
                </span>
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                  {new Date(selectedReservation.waktu_mulai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} - {new Date(selectedReservation.waktu_selesai_rencana).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                </h3>
              </div>
              <button 
                onClick={() => setSelectedReservation(null)}
                className="text-slate-400 hover:text-rose-500 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Isi Detail */}
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pemohon / Periset</p>
                <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedReservation.profiles?.nama_lengkap || 'Periset'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedReservation.profiles?.instansi || 'PRTPP BRIN'}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Reservasi</p>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                  selectedReservation.status_reservasi === 'Disetujui' || selectedReservation.status_reservasi === 'Sedang Berjalan'
                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' 
                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                }`}>
                  {selectedReservation.status_reservasi}
                </span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  Tujuan Riset / Pengujian:
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  "{selectedReservation.tujuan_riset || 'Tidak ada keterangan khusus.'}"
                </p>
              </div>
            </div>

            {/* Tombol Tutup */}
            <div className="pt-2">
              <button
                onClick={() => setSelectedReservation(null)}
                className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl transition-colors text-xs cursor-pointer"
              >
                Tutup Jendela
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}