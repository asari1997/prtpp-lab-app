'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from 'recharts';
import { Search, Filter, ArrowUpDown, ServerOff, Cpu, Zap } from 'lucide-react';
import { AlatUtilisasi } from './types';

const BAR_COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#818cf8', '#a5b4fc', '#c7d2fe'];
const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function EquipmentChartSection({ allUtilisasiList }: { allUtilisasiList: AlatUtilisasi[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'jam' | 'sesi' | 'nama'>('jam');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pengelompokan Kategori untuk Donut Chart PC Layout
  const kategoriStats = useMemo(() => {
    const map: Record<string, number> = {};
    allUtilisasiList.forEach(item => {
      const kat = item.kategori || 'Lainnya';
      map[kat] = (map[kat] || 0) + item.totalJamAktif;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number(value.toFixed(1)) }));
  }, [allUtilisasiList]);

  // Filter & Sort Logic
  const filteredList = useMemo(() => {
    return allUtilisasiList
      .filter(item => {
        const matchSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            item.lokasi.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        let compA = 0;
        let compB = 0;
        if (sortBy === 'jam') { compA = a.totalJamAktif; compB = b.totalJamAktif; }
        else if (sortBy === 'sesi') { compA = a.sesi; compB = b.sesi; }
        else { return sortOrder === 'asc' ? a.nama.localeCompare(b.nama) : b.nama.localeCompare(a.nama); }

        return sortOrder === 'desc' ? compB - compA : compA - compB;
      });
  }, [allUtilisasiList, searchTerm, statusFilter, sortBy, sortOrder]);

  const topChartData = useMemo(() => {
    return [...allUtilisasiList]
      .sort((a, b) => b.totalJamAktif - a.totalJamAktif)
      .slice(0, 6)
      .map(item => ({
        nama: item.nama.length > 15 ? `${item.nama.substring(0, 15)}...` : item.nama,
        fullNama: item.nama,
        jam: Number(item.totalJamAktif.toFixed(1)),
        rate: item.utilisasiRate
      }));
  }, [allUtilisasiList]);

  return (
    <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 transition-colors">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Analisis Utilisasi & Efisiensi Alat
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Grafik beban kerja instrumen utama dan distribusi utilisasi berdasarkan kategori lab.
          </p>
        </div>
      </div>

      {/* GRID LAYOUT: BAR CHART & CATEGORY DONUT (TAMPILAN PC TERTATA RAPI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        
        {/* GRAFIK UTAMA BAR CHART (8 KOLOM PC) */}
        <div className="lg:col-span-8 h-72 w-full pt-2">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-blue-600" /> Top 6 Instrumen Pemakaian Terbanyak (Jam)
          </p>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={topChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
              <XAxis dataKey="nama" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl text-xs space-y-1 border border-slate-700">
                        <p className="font-bold">{data.fullNama}</p>
                        <p className="text-blue-400 font-black">{data.jam} Jam Pemakaian</p>
                        <p className="text-slate-400 text-[10px]">{data.rate}% Kapasitas Terpakai</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="jam" radius={[8, 8, 0, 0]} barSize={36}>
                {topChartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* DONUT CHART DISTRIBUSI KATEGORI (4 KOLOM PC - MENGISI RUANG KOSONG) */}
        <div className="lg:col-span-4 bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80 flex flex-col items-center justify-center h-72">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5 self-start">
            <Zap className="w-4 h-4 text-amber-500" /> Jam Kerja Per Kategori Lab
          </p>
          <div className="w-full h-44 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={kategoriStats} innerRadius={45} outerRadius={65} paddingAngle={4} dataKey="value">
                  {kategoriStats.map((_, index) => (
                    <Cell key={`cell-kat-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-md border border-slate-700">
                          <p className="font-bold">{d.name}: <span className="text-emerald-400">{d.value} Jam</span></p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2">
            {kategoriStats.slice(0, 3).map((k, i) => (
              <span key={k.name} className="flex items-center gap-1 font-semibold">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}></span>
                {k.name}
              </span>
            ))}
          </div>
        </div>

      </div>

      {/* TOOLBAR SEARCH, FILTER & SORT */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama / lokasi alat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* FILTER STATUS */}
          <div className="flex items-center gap-1 text-xs bg-slate-50 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="dark:bg-slate-900">Semua Status</option>
              <option value="Tersedia" className="dark:bg-slate-900">Tersedia</option>
              <option value="Perbaikan" className="dark:bg-slate-900">Perbaikan</option>
              <option value="Rusak" className="dark:bg-slate-900">Rusak</option>
            </select>
          </div>

          {/* SORT ORDER */}
          <button
            onClick={() => {
              if (sortBy === 'jam') setSortBy('sesi');
              else if (sortBy === 'sesi') setSortBy('nama');
              else setSortBy('jam');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            Sort: <span className="text-blue-600 dark:text-blue-400 uppercase">{sortBy}</span>
          </button>
        </div>
      </div>

      {/* TABEL INSTRUMEN INTERAKTIF */}
      <div className="overflow-x-auto max-h-72 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl">
        {filteredList.length > 0 ? (
          filteredList.map((item) => (
            <div key={item.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
              <div className="min-w-0 pr-4">
                <p className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate">{item.nama}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Lokasi: {item.lokasi} • Status: <span className={`font-bold ${item.status === 'Tersedia' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{item.status}</span>
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-black text-blue-600 dark:text-blue-400">{item.totalJamAktif.toFixed(1)} Jam</span>
                <p className="text-[10px] text-slate-400 font-semibold">{item.sesi} Sesi Pengujian</p>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-2">
            <ServerOff className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-medium">Tidak ada instrumen yang sesuai dengan pencarian Anda.</p>
          </div>
        )}
      </div>
    </section>
  );
}