// src/app/(protected)/dashboard/PushNotificationModal.tsx
'use client';

import { useEffect, useState } from 'react';
import { subscribeUserToPush } from '../../../lib/pushClient';

export default function PushNotificationModal() {
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      return;
    }

    const snoozeUntil = localStorage.getItem('push_prompt_snooze_until');
    if (snoozeUntil) {
      const snoozeTime = parseInt(snoozeUntil, 10);
      if (Date.now() < snoozeTime) {
        return;
      }
    }

    const timer = setTimeout(() => {
      setShowModal(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const handleEnableNotification = async () => {
    setIsLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        await subscribeUserToPush();
        localStorage.removeItem('push_prompt_snooze_until');
        setShowModal(false);
      } else {
        snoozeNotification(7);
      }
    } catch (error) {
      console.error('Gagal mengaktifkan notifikasi:', error);
      snoozeNotification(7);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSnooze = () => {
    snoozeNotification(7);
  };

  const snoozeNotification = (days: number) => {
    const expireTime = Date.now() + days * 24 * 60 * 60 * 1000;
    localStorage.setItem('push_prompt_snooze_until', expireTime.toString());
    setShowModal(false);
  };

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
        
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto text-3xl border border-indigo-100 dark:border-indigo-900/40 shadow-xs">
            🔔
          </div>
          
          <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            Aktifkan Notifikasi Pengingat
          </h3>
          
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Dapatkan peringatan penting <strong>H-15 menit sebelum waktu jadwal alat</strong>, pemberitahuan persetujuan reservasi, serta status pengajuan secara <i>real-time</i>.
          </p>
        </div>

        <div className="my-5 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2 text-left">
          <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span className="text-emerald-500 font-bold">✓</span>
            <span>Pengingat otomatis sebelum waktu reservasi dimulai.</span>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span className="text-emerald-500 font-bold">✓</span>
            <span>Mencegah keterlambatan dan penurunan poin disiplin periset.</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={handleEnableNotification}
            disabled={isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-3.5 rounded-2xl shadow-md transition-all active:scale-98 disabled:opacity-50 cursor-pointer flex justify-center items-center gap-2"
          >
            {isLoading ? <span>Memproses...</span> : <span>🔔 Aktifkan Notifikasi Sekarang</span>}
          </button>

          <button
            onClick={handleSnooze}
            disabled={isLoading}
            className="w-full bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-xs py-2.5 rounded-2xl transition-all cursor-pointer"
          >
            Nanti Saja (Ingatkan Pekan Depan)
          </button>
        </div>

      </div>
    </div>
  );
}