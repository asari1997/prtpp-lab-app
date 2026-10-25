// src/app/(protected)/dashboard/RiwayatStokModal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '../../../lib/supabase/client';

interface RiwayatStokModalProps {
  inventarisId: string;
  namaBarang: string;
  satuan: string;
  onClose: () => void;
}

export default function RiwayatStokModal({
  inventarisId,
  namaBarang,
  satuan,
  onClose,
}: RiwayatStokModalProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    // 1. Fetch data riwayat awal beserta profil pengguna
    async function fetchLogs() {
      const { data, error } = await supabase
        .from('log_stok_inventaris')
        .select(`
          *,
          profiles:user_id ( nama_lengkap )
        `)
        .eq('inventaris_id', inventarisId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setLogs(data);
      }
      setLoading(false);
    }

    fetchLogs();

    // 2. Langganan (Subscribe) Perubahan Realtime dari Supabase
    const channel = supabase
      .channel(`realtime-log-${inventarisId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'log_stok_inventaris',
          filter: `inventaris_id=eq.${inventarisId}`,
        },
        async (payload) => {
          // Ambil nama profil dari user baru
          let userNama = 'Sistem/User';
          if (payload.new.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('nama_lengkap')
              .eq('id', payload.new.user_id)
              .single();
            if (profile?.nama_lengkap) userNama = profile.nama_lengkap;
          }

          const newLogWithProfile = {
            ...payload.new,
            profiles: { nama_lengkap: userNama },
          };

          setLogs((prevLogs) => [newLogWithProfile, ...prevLogs]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [inventarisId]);

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full border border-slate-100 dark:border-slate-800 p-6 space-y-4 text-left relative">
        <div className="flex justify-between items-start pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span>Riwayat Stok Bahan</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Real-time Terhubung"></span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {namaBarang}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold p-1 cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <p className="text-center py-8 text-xs text-slate-400">Memuat riwayat...</p>
          ) : logs.length > 0 ? (
            logs.map((log) => {
              const isPlus = Number(log.perubahan) > 0;
              const namaUserLog = log.profiles?.nama_lengkap || 'Pengguna Sistem';

              return (
                <div
                  key={log.id}
                  className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs transition-colors"
                >
                  <div className="pr-2">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                        {log.keterangan || 'Perubahan Stok'}
                    </p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                        👤 Oleh: {namaUserLog}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {new Date(log.created_at).toLocaleString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-black text-sm ${
                        isPlus ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {isPlus ? `+${log.perubahan}` : log.perubahan} {satuan}
                    </span>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {log.stok_sebelum} → {log.stok_sesudah} {satuan}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
              Belum ada riwayat perubahan stok untuk bahan ini.
            </p>
          )}
        </div>

        {/* TOMBOL TUTUP DENGAN HOVER TEKS KONTRAS */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 dark:hover:text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
        >
          Tutup
        </button>
      </div>
    </div>
  );
}