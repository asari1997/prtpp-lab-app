// src/app/(protected)/admin/reservasi/ActionButtons.tsx
'use client';

import { useState } from 'react';
import { updatePersetujuanAdmin } from '../../../../lib/actions/reservasi';

export default function ActionButtons({
  reservasiId,
  statusReservasi
}: {
  reservasiId: string;
  statusReservasi: string;
}) {
  const [loading, setLoading] = useState(false);
  const [showTolakModal, setShowTolakModal] = useState(false);
  const [alasan, setAlasan] = useState('');

  const handleSetuju = async () => {
    if (!confirm('Setujui pengajuan reservasi alat ini?')) return;
    setLoading(true);
    try {
      const res = await updatePersetujuanAdmin(reservasiId, 'Disetujui');
      if (!res.success) {
        alert(res.message || 'Gagal memproses persetujuan.');
      }
    } catch (err: any) {
      alert('Terjadi kesalahan: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTolakSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alasan.trim()) {
      alert('Harap masukkan alasan penolakan.');
      return;
    }

    setLoading(true);
    try {
      const res = await updatePersetujuanAdmin(reservasiId, 'Ditolak', alasan);
      if (res.success) {
        setShowTolakModal(false);
        setAlasan('');
      } else {
        alert(res.message || 'Gagal menolak reservasi.');
      }
    } catch (err: any) {
      alert('Terjadi kesalahan: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (statusReservasi === 'Sedang Berjalan') {
    return (
      <button
        disabled={loading}
        onClick={async () => {
          if (confirm('Selesaikan sesi penggunaan alat ini secara paksa?')) {
            setLoading(true);
            await updatePersetujuanAdmin(reservasiId, 'Disetujui');
            setLoading(false);
          }
        }}
        className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 py-1.5 px-3 rounded-lg border border-rose-200 dark:border-rose-900/40 transition-colors"
      >
        {loading ? 'Memproses...' : '⏹️ Selesai Paksa'}
      </button>
    );
  }

  return (
    <>
      <div className="flex items-center justify-center gap-1.5">
        <button
          onClick={handleSetuju}
          disabled={loading}
          className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white py-1.5 px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 shadow-sm transition-all duration-150 hover:shadow-md active:scale-95 disabled:opacity-50"
        >
          {loading ? '...' : '✓ Setujui'}
        </button>

        <button
          onClick={() => setShowTolakModal(true)}
          disabled={loading}
          className="text-[10px] font-bold text-rose-700 dark:text-rose-200 bg-rose-100/80 dark:bg-rose-950/70 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white py-1.5 px-2.5 rounded-lg border border-rose-300 dark:border-rose-700/80 shadow-sm transition-all duration-150 hover:shadow-md hover:border-rose-600 active:scale-95 disabled:opacity-50"
        >
          ✕ Tolak
        </button>
      </div>

      {/* Modal Masukkan Alasan Penolakan */}
      {showTolakModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 text-left animate-in fade-in zoom-in duration-150">
            <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 mb-2">
              Alasan Penolakan Reservasi
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Pesan ini akan dikirimkan langsung ke browser/layar periset terkait.
            </p>

            <form onSubmit={handleTolakSubmit} className="space-y-4">
              <textarea
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Contoh: Alat sedang dalam jadwal maintenance darurat atau jam bentrok dengan riset prioritas."
                rows={3}
                required
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-rose-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTolakModal(false)}
                  disabled={loading}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {loading ? 'Mengirim...' : 'Konfirmasi Tolak & Beri Notif'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}