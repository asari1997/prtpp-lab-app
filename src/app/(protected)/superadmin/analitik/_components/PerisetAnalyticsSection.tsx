'use client';

import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, Award, AlertTriangle, ShieldAlert } from 'lucide-react';
import { UserDisiplin } from './types';

interface PerisetProps {
  topDisiplin: UserDisiplin[];
  userPerluEvaluasi: UserDisiplin[];
  sortedDisiplinUsers: UserDisiplin[];
}

export default function PerisetAnalyticsSection({ topDisiplin, userPerluEvaluasi, sortedDisiplinUsers }: PerisetProps) {
  const [searchPeriset, setSearchPeriset] = useState('');

  // 1. Dapatkan periset dengan poin terkecil (Kritis) untuk Highlight Alert Box
  const worstUser = useMemo(() => {
    if (userPerluEvaluasi.length === 0) return null;
    return [...userPerluEvaluasi].sort((a, b) => a.poin_disiplin - b.poin_disiplin)[0];
  }, [userPerluEvaluasi]);

  // 2. Filter pencarian
  const filteredUsers = useMemo(() => {
    return sortedDisiplinUsers.filter(u =>
      u.nama_lengkap.toLowerCase().includes(searchPeriset.toLowerCase()) ||
      u.instansi.toLowerCase().includes(searchPeriset.toLowerCase())
    );
  }, [sortedDisiplinUsers, searchPeriset]);

  return (
    <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6 transition-colors">
      <div className="space-y-6">
        <div>
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Budaya & Kedisiplinan Periset
          </h2>
          <p className="text-xs text-slate-400">Monitoring periset teladan dan indikator evaluasi periset aktif.</p>
        </div>

        {/* HIGHLIGHT PERISET DENGAN SKOR TERENDAH (MISAL: POIN 28) */}
        {worstUser && (
          <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-2xl flex items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-500 text-white rounded-xl shrink-0">
                <ShieldAlert className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Periset Membutuhkan Intervensi Segera
                </p>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{worstUser.nama_lengkap}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{worstUser.instansi} • {worstUser.tipe_user}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-lg font-black text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/80 px-2.5 py-1 rounded-xl">
                {worstUser.poin_disiplin} Poin
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* TOP 5 DISIPLIN */}
          <div className="space-y-2 bg-slate-50/50 dark:bg-slate-800/30 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800/80">
            <h3 className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <Award className="w-4 h-4" /> Top 5 Periset Teladan
            </h3>
            <div className="space-y-1.5">
              {topDisiplin.map((u, i) => (
                <div key={u.id} className="flex justify-between items-center p-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]" title={u.nama_lengkap}>
                    {i + 1}. {u.nama_lengkap}
                  </span>
                  <span className="font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded text-[11px]">
                    ⭐ {u.poin_disiplin} Poin
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* PERLU EVALUASI (< 70) - DIURUTKAN DARI TERKECIL */}
          <div className="space-y-2 bg-rose-50/30 dark:bg-rose-950/10 p-3.5 rounded-2xl border border-rose-100/60 dark:border-rose-900/30">
            <h3 className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" /> Perlu Evaluasi (Urut Terendah)
            </h3>
            {userPerluEvaluasi.length > 0 ? (
              <div className="space-y-1.5">
                {userPerluEvaluasi.slice(0, 5).map((u, i) => (
                  <div key={u.id} className="flex justify-between items-center p-2 bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-900/40 rounded-xl text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]" title={u.nama_lengkap}>
                      {i + 1}. {u.nama_lengkap}
                    </span>
                    <span className="font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded text-[11px]">
                      {u.poin_disiplin} Poin
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-4 text-center">
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 italic font-medium">
                  ✓ Seluruh periset aktif memiliki skor baik (&ge; 70).
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <details className="group cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800">
        <summary className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white p-3 rounded-2xl text-xs font-bold transition flex items-center justify-between list-none shadow-sm">
          <span>🛡️ Daftar Kepatuhan Seluruh Periset ({sortedDisiplinUsers.length})</span>
          <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform" />
        </summary>
        
        <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama periset..."
              value={searchPeriset}
              onChange={(e) => setSearchPeriset(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
            {filteredUsers.map(usr => (
              <div key={usr.id} className="py-2 flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{usr.nama_lengkap}</p>
                  <p className="text-[10px] text-slate-400 truncate">{usr.instansi} • {usr.tipe_user}</p>
                </div>
                <span className={`px-2 py-0.5 rounded font-black text-xs ${
                  usr.poin_disiplin < 70
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }`}>
                  {usr.poin_disiplin} Poin
                </span>
              </div>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}