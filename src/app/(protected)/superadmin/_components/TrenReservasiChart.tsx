'use client';

import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Cpu, Filter } from 'lucide-react';
import { MonthlyTrendStat, TopToolStat } from './types';

interface TrenProps {
  trendData: MonthlyTrendStat[];
  topTools: TopToolStat[];
  currentYear: number;
}

export default function TrenReservasiChart({ trendData, topTools, currentYear }: TrenProps) {
  const [viewMode, setViewMode] = useState<'breakdown' | 'total'>('breakdown');
  const maxUsage = Math.max(...topTools.map(t => t.jumlah), 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* AREA CHART TREN RESERVASI (7 KOLOM PC) */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Tren Aktivitas Reservasi {currentYear}
            </h3>
            
            {/* Toggle Mode Tampilan */}
            <button
              onClick={() => setViewMode(prev => prev === 'breakdown' ? 'total' : 'breakdown')}
              className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              <Filter className="w-3 h-3 text-purple-500" />
              {viewMode === 'breakdown' ? 'Lihat Total' : 'Lihat Breakdown'}
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            {viewMode === 'breakdown' 
              ? 'Rincian status reservasi: Selesai, Aktif/Disetujui, dan Batal/Ditolak.' 
              : 'Akumulasi seluruh pengajuan reservasi yang masuk.'}
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSelesai" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.7}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorAktif" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.7}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorBatal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.5}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
              <XAxis dataKey="bulan" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload as MonthlyTrendStat;
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-2xl text-xs shadow-xl border border-slate-700 space-y-1">
                        <p className="font-bold border-b border-slate-800 pb-1">Bulan {d.bulan} {currentYear}</p>
                        <p className="text-emerald-400 font-semibold">✓ Selesai: {d.selesai} Sesi</p>
                        <p className="text-blue-400 font-semibold">⏳ Aktif/Disetujui: {d.aktif} Sesi</p>
                        <p className="text-rose-400 font-semibold">❌ Batal/Ditolak: {d.batal} Sesi</p>
                        <p className="text-purple-300 font-extrabold pt-1 border-t border-slate-800">Total Pengajuan: {d.total} Sesi</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px' }} />

              {viewMode === 'breakdown' ? (
                <>
                  <Area type="monotone" dataKey="selesai" name="Selesai" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSelesai)" />
                  <Area type="monotone" dataKey="aktif" name="Aktif / Disetujui" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorAktif)" />
                  <Area type="monotone" dataKey="batal" name="Batal / Ditolak" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorBatal)" />
                </>
              ) : (
                <Area type="monotone" dataKey="total" name="Total Permintaan" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              )}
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