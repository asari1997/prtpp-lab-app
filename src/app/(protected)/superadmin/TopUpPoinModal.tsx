// src/app/(protected)/superadmin/TopUpPoinModal.tsx
'use client';

import { useState } from 'react';
import { createClient } from '../../../lib/supabase/client';
import { useRouter } from 'next/navigation';

interface TopUpPoinModalProps {
  userId: string;
  namaUser: string;
  poinSaatIni: number;
}

export default function TopUpPoinModal({ userId, namaUser, poinSaatIni }: TopUpPoinModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [jumlahPoin, setJumlahPoin] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ poin_disiplin: jumlahPoin })
        .eq('id', userId);

      if (error) throw error;

      alert(`Berhasil memperbarui poin disiplin untuk ${namaUser} menjadi ${jumlahPoin}!`);
      setIsOpen(false);
      router.refresh();
    } catch (err: any) {
      alert(`Gagal memperbarui poin: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 dark:text-amber-300 rounded-lg text-[11px] font-black border border-amber-200 dark:border-amber-800 transition-colors cursor-pointer flex items-center gap-1"
        title="Top Up Poin Disiplin"
      >
        <span>⭐ {poinSaatIni ?? 100} Poin</span>
        <span className="text-[9px] bg-amber-200 dark:bg-amber-800 px-1 rounded">+</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6 space-y-4">
            
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  Top Up Poin Disiplin
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{namaUser}</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-rose-500 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleTopUp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Atur Poin Disiplin Baru
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={jumlahPoin}
                  onChange={(e) => setJumlahPoin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
                <p className="text-[10px] text-slate-400 mt-1">Standard batas poin maksimal adalah 100.</p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold py-2 rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 rounded-xl text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Simpan...' : 'Simpan Poin'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </>
  );
}