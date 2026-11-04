'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Users, Search, ChevronRight, UserCheck, ShieldAlert } from 'lucide-react';
import TombolAturKuota from '../TombolAturKuota';

interface MenteeDetail {
  id: string;
  nama: string;
  jenjang: string;
  instansi: string;
}

interface HostDetail {
  id: string;
  nama: string;
  mentees: MenteeDetail[];
}

interface KelrisStats {
  internal: number;
  eksternalTotal: number;
  hosts: Record<string, HostDetail>;
}

interface KelrisInteractiveProps {
  sortedDistribusi: [string, KelrisStats][];
  kuotaMapData: Record<string, any>;
  masterDataList: any[];
}

export default function KelrisInteractiveSection({
  sortedDistribusi,
  kuotaMapData,
  masterDataList
}: KelrisInteractiveProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKelris, setFilterKelris] = useState('ALL');

  // Transform Data untuk Stacked Bar Chart Recharts
  const chartData = useMemo(() => {
    return sortedDistribusi.map(([kelris, data]) => ({
      name: kelris.length > 18 ? `${kelris.substring(0, 18)}...` : kelris,
      fullName: kelris,
      Internal: data.internal,
      Eksternal: data.eksternalTotal
    }));
  }, [sortedDistribusi]);

  // Filter List Kelris berdasarkan Pencarian & Filter Dropdown
  const filteredKelris = useMemo(() => {
    return sortedDistribusi.filter(([kelris, data]) => {
      const matchSelect = filterKelris === 'ALL' || kelris === filterKelris;
      const matchSearch =
        kelris.toLowerCase().includes(searchTerm.toLowerCase()) ||
        Object.values(data.hosts).some(
          h =>
            h.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
            h.mentees.some(m => m.nama.toLowerCase().includes(searchTerm.toLowerCase()) || m.instansi.toLowerCase().includes(searchTerm.toLowerCase()))
        );

      return matchSelect && matchSearch;
    });
  }, [sortedDistribusi, searchTerm, filterKelris]);

  const jenjangList = useMemo(() => {
    return masterDataList.filter(m => m.kategori === 'JENJANG_EKSTERNAL').map(m => m.nilai);
  }, [masterDataList]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 📊 GRAFIK RECHARTS: KOMPOSISI PERISET PER KELRIS */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Perbandingan Komposisi Civitas Per Kelompok Riset
            </h3>
            <p className="text-xs text-slate-400">Rasio periset internal vs eksternal di tiap Kelris.</p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700 space-y-1">
                        <p className="font-bold text-blue-400">{d.fullName}</p>
                        <p className="text-emerald-400 font-semibold">Internal: {d.Internal} Periset</p>
                        <p className="text-blue-300 font-semibold">Eksternal: {d.Eksternal} Periset</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="Internal" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} barSize={32} />
              <Bar dataKey="Eksternal" stackId="a" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 🔍 TOOLBAR PENCARIAN & FILTER KELRIS */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50 dark:bg-slate-900">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Detail Matriks Kuota & Pembimbingan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Monitoring periset eksternal berdasarkan Peneliti Host pendamping.</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Filter Dropdown Kelris */}
            <select
              value={filterKelris}
              onChange={(e) => setFilterKelris(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
            >
              <option value="ALL">Semua Kelris</option>
              {sortedDistribusi.map(([k]) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>

            {/* Input Cari Host/Mentee */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari Host / Mentee..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* LIST ACCORDION KELRIS WITH PROGRESS METERS */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
          {filteredKelris.length > 0 ? (
            filteredKelris.map(([kelris, data]) => {
              const kuotaObj = kuotaMapData[kelris]?.kuota_jenjang;
              const totalKuotaEksternal = kuotaObj
                ? Object.values(kuotaObj).reduce((sum: number, val: any) => sum + Number(val), 0)
                : 0;

              const percentUsed = totalKuotaEksternal > 0
                ? Math.min(Math.round((data.eksternalTotal / totalKuotaEksternal) * 100), 100)
                : 0;

              return (
                <details key={kelris} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <summary className="cursor-pointer flex flex-col md:flex-row md:items-center justify-between p-5 list-none outline-none sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-10 gap-3">
                    <div className="flex items-center gap-3">
                      <span className="bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg text-slate-400 group-open:rotate-90 transition-transform">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">{kelris}</span>
                        
                        {/* MINI KUOTA PROGRESS BAR ON HEADER */}
                        {totalKuotaEksternal > 0 && (
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-28 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-500 ${percentUsed >= 90 ? 'bg-rose-500' : 'bg-blue-500'}`}
                                style={{ width: `${percentUsed}%` }}
                              ></div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">
                              {percentUsed}% Kapasitas Kuota
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-10 md:ml-0">
                      <span className="flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold px-3 py-1 rounded-lg text-xs">
                        Internal {data.internal}
                      </span>
                      <span className="flex items-center gap-1.5 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold px-3 py-1 rounded-lg text-xs">
                        Eksternal {data.eksternalTotal} {totalKuotaEksternal > 0 ? `/ ${totalKuotaEksternal}` : ''}
                      </span>
                      <TombolAturKuota kelris={kelris} kuotaData={kuotaMapData[kelris]} jenjangList={jenjangList} />
                    </div>
                  </summary>

                  <div className="px-6 pb-6 pt-2 ml-4 border-l-2 border-slate-100 dark:border-slate-800 space-y-4">
                    {totalKuotaEksternal > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3 bg-blue-50 dark:bg-blue-950/30 p-2.5 rounded-xl border border-blue-100 dark:border-blue-900/30">
                        <span className="text-[10px] font-bold text-blue-600 uppercase mr-2 flex items-center">Batas Kuota Jenjang:</span>
                        {Object.entries(kuotaObj || {}).map(([j, batas]) => (
                          Number(batas) > 0 && (
                            <span key={j} className="text-xs bg-white dark:bg-slate-900 font-bold text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              {j}: <span className="text-blue-600 dark:text-blue-400 ml-1">{Number(batas)}</span>
                            </span>
                          )
                        ))}
                      </div>
                    )}

                    {Object.values(data.hosts).map(host => (
                      <div key={host.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
                          <p className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            <UserCheck className="w-4 h-4 text-blue-500" /> Host: {host.nama}
                          </p>
                          <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2.5 py-0.5 rounded-full">
                            {host.mentees.length} Mentee
                          </span>
                        </div>
                        {host.mentees.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {host.mentees.map(m => (
                              <div key={m.id} className="flex flex-col bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{m.nama}</span>
                                <span className="text-[10px] text-slate-400 mt-0.5 truncate">{m.instansi} • <strong className="text-blue-500">{m.jenjang}</strong></span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">Belum ada periset eksternal bimbingan.</p>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              );
            })
          ) : (
            <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-2">
              <ShieldAlert className="w-8 h-8 text-slate-400" />
              <p className="text-xs font-medium">Tidak ada kelompok riset atau periset yang sesuai pencarian.</p>
            </div>
          )}
        </div>
      </section>

    </div>
  );
}