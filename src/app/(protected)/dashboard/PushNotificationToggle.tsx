// src/app/(protected)/dashboard/PushNotificationToggle.tsx
'use client';

import { useState, useEffect } from 'react';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushNotificationToggle() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
      setIsSupported(true);
      navigator.serviceWorker.ready.then((reg) => {
        reg.pushManager.getSubscription().then((sub) => {
          if (sub) {
            setIsSubscribed(true);
          }
        });
      });
    }
  }, []);

  const handleSubscribe = async () => {
    setLoading(true);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert('Izin notifikasi belum diberikan (Status: ' + permission + '). Silakan izinkan notifikasi di pengaturan browser Anda.');
        setLoading(false);
        return;
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        alert('NEXT_PUBLIC_VAPID_PUBLIC_KEY tidak ditemukan di .env.local!');
        setLoading(false);
        return;
      }

      // 1. Ambil Service Worker
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      }
      await navigator.serviceWorker.ready;

      // 2. Unsubscribe pendaftaran lama di browser jika ada untuk reset total
      let sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
      }

      // 3. Buat Subscription Baru di Browser
      const convertedKey = urlBase64ToUint8Array(publicKey);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey
      });

      const subJSON = sub.toJSON();

      // 4. Kirim dan simpan ulang ke tabel Supabase `push_subscriptions`
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subJSON)
      });

      const data = await res.json();
      if (data.success) {
        setIsSubscribed(true);
        alert('Sukses! Notifikasi dan token browser Anda berhasil didaftarkan ulang ke database.');
      } else {
        alert('Gagal mengaktifkan notifikasi: ' + data.message);
      }
    } catch (err: any) {
      console.error('Error saat subscribe:', err);
      alert('Error: ' + (err?.message || err));
    } finally {
      setLoading(false);
    }
  };

  if (!isSupported) return null;

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleSubscribe}
        disabled={loading}
        title={isSubscribed ? "Notifikasi aktif. Klik untuk mendaftarkan ulang/sinkronisasi token browser." : "Nyalakan Notifikasi"}
        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer ${
          isSubscribed
            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span>{isSubscribed ? '🔔' : '🔕'}</span>
        <span>
          {loading 
            ? 'Menyimpan...' 
            : isSubscribed 
              ? 'Notifikasi Aktif (Klik utk Sinkron Ulang)' 
              : 'Nyalakan Notifikasi'}
        </span>
      </button>
    </div>
  );
}