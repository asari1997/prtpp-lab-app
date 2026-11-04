'use client';

import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Cpu } from 'lucide-react';
import { MonthlyTrendStat, TopToolStat } from './types';

interface TrenProps {
  trendData: MonthlyTrendStat[];
  topTools: TopToolStat[];
  currentYear: number;
}

export default function TrenReservasiChart({ trendData, topTools, currentYear }: TrenProps) {
  const maxUsage = Math.max(...topTools.map(t => t.jumlah), 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* AREA CHART TREN RESERVASI (7 KOLOM PC) */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            Tren Aktivitas Reservasi Tahun {currentYear}
          </h3>
          <p className="text-xs text-slate-400 mb-4">Frekuensi pengajuan reservasi alat per bulan.</p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
              <XAxis dataKey="bulan" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
                        <p className="font-bold">Bulan {d.bulan}: <span className="text-purple-400 font-black">{d.jumlah} Sesi</span></p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area type="monotone" dataKey="jumlah" stroke="#a855f7" strokeWidth={3} fillOpacity={1} fill="url(#colorTrend)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TOP INSTRUMEN (5 KOLOM PC) */}
      <div className="lg:col-span-5 bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-sm text-white flex flex-col justify-between">
        <div>
          <h3 className="text-xs font-extrabold text-blue-400 uppercase tracking-wider flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-blue-500" /> 5 Instrumen Terpopuler
          </h3>

          <div className="space-y-4">
            {topTools.map((t, idx) => (
              <div key={t.nama}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold truncate max-w-[200px]" title={t.nama}>{idx + 1}. {t.nama}</span>
                  <span className="text-blue-400 font-bold shrink-0">{t.jumlah} sesi</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all duration-700"
                    style={{ width: `${(t.jumlah / maxUsage) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-slate-400 italic mt-4 pt-3 border-t border-slate-800">
          *Dihitung dari reservasi berstatus Disetujui / Selesai.
        </p>
      </div>

    </div>
  );
}