'use client';

import React from 'react';
import { Activity, Clock, Award, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';

interface KpiCardsProps {
  uptimeRate: number;
  alatTersedia: number;
  alatPerbaikan: number;
  totalJamOperasi: number;
  rataRataPoinDisiplin: number;
  kritisCount: number;
}

export default function KpiCards({
  uptimeRate,
  alatTersedia,
  alatPerbaikan,
  totalJamOperasi,
  rataRataPoinDisiplin,
  kritisCount
}: KpiCardsProps) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* UPTIME */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kesiapan Alat (Uptime)</p>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl text-emerald-600">
            <Activity className="w-5 h-5" />
          </div>
        </div>
        <p className="text-3xl font-black text-slate-800 dark:text-slate-100">{uptimeRate}%</p>
        <p className="text-[11px] text-emerald-600 font-bold mt-2 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> {alatTersedia} Siap Pakai • {alatPerbaikan} Dalam Perbaikan
        </p>
      </div>

      {/* OPERASI RIIL */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Jam Operasi Riil</p>
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 rounded-2xl text-blue-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <p className="text-3xl font-black text-slate-800 dark:text-slate-100">
          {totalJamOperasi} <span className="text-sm font-bold text-slate-500">Jam</span>
        </p>
        <p className="text-[11px] text-blue-600 font-bold mt-2 flex items-center gap-1">
          <TrendingUp className="w-3.5 h-3.5" /> Dihitung dari eksekusi jam aktual
        </p>
      </div>

      {/* DISIPLIN */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Skor Kedisiplinan</p>
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-2xl text-indigo-600">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <p className="text-3xl font-black text-slate-800 dark:text-slate-100">
          {rataRataPoinDisiplin} <span className="text-sm font-bold text-slate-500">/ 100</span>
        </p>
        <p className="text-[11px] text-slate-400 mt-2 font-medium">Indeks kepatuhan SOP periset aktif</p>
      </div>

      {/* STOK KRITIS */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bahan Kritis (&lt;14 Hari)</p>
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 rounded-2xl text-rose-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <p className="text-3xl font-black text-rose-600 dark:text-rose-400">
          {kritisCount} <span className="text-sm font-bold text-slate-500">Item</span>
        </p>
        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-2 font-bold">Membutuhkan re-stock segera</p>
      </div>
    </section>
  );
}