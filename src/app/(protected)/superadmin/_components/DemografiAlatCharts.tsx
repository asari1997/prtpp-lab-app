'use client';

import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Wrench, GraduationCap } from 'lucide-react';
import { StatusAlatStat, JenjangStat } from './types';

interface DemografiProps {
  statusAlatData: StatusAlatStat[];
  jenjangData: JenjangStat[];
  totalAlat: number;
  totalEksternal: number;
}

export default function DemografiAlatCharts({ statusAlatData, jenjangData, totalAlat, totalEksternal }: DemografiProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* STATUS KESIAPAN ALAT */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
            <Wrench className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Status Kesiapan Operasional Alat
          </h3>
          <p className="text-xs text-slate-400">Katalog {totalAlat} instrumen pengujian.</p>
        </div>

        <div className="h-60 w-full my-2">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusAlatData}
                innerRadius={45}
                outerRadius={70}
                paddingAngle={4}
                dataKey="value"
              >
                {statusAlatData.map((entry, index) => (
                  <Cell key={`cell-alat-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-xl border border-slate-700">
                        <p className="font-bold">{d.name}: <span className="font-black" style={{ color: d.color }}>{d.value} Alat</span></p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* DEMOGRAFI JENJANG EKSTERNAL */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Sebaran Jenjang Pendidikan Eksternal
            </h3>
            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800">
              {totalEksternal} Civitas Aktif
            </span>
          </div>
          <p className="text-xs text-slate-400">Tingkat pendidikan periset eksternal non-BRIN.</p>
        </div>

        <div className="h-60 w-full my-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={jenjangData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.15} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis dataKey="jenjang" type="category" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={80} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-xl border border-slate-700">
                        <p className="font-bold">{d.jenjang}: <span className="text-blue-400 font-black">{d.jumlah} Orang</span></p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="jumlah" fill="#3b82f6" radius={[0, 8, 8, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}